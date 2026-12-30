"""Trace connected building-access paths. Coordinates are synthetic game metres.

Only the free-space topology is rasterised. The final centres and swept
pavements are checked against the original vector obstacles in lanes.py.
"""
import math
import numpy as np
from shapely import (LineString,Point,STRtree,union_all,get_parts,prepare,box,
                     contains_xy,Polygon)
from skimage.morphology import skeletonize

import networkx as nx

def trace(free):
 # One sample per metre; keep diagonal steps only if neither orthogonal step
 # exists. This avoids counting 3-pixel triangles as junctions.
 mask=contains_xy(free,np.arange(-1420,1110)[None,:],np.arange(-1200,910)[:,None])
 b=skeletonize(mask)
 z,x=np.nonzero(b)
 P=set(zip((x-1420).tolist(),(z-1200).tolist()))
 H=nx.Graph()
 for x,y in sorted(P):
  for i,j in [(1,0),(0,1),(1,1),(-1,1)]:
   if (x+i,y+j) in P and (not i*j or ((x+i,y) not in P and (x,y+j) not in P)):
    H.add_edge((x,y),(x+i,y+j))
 return H

def chains(H):
 used=set()
 for s in H:
  if H.degree(s)==2:continue
  for t in H[s]:
   if (s,t) in used:continue
   p=[s,t]
   while H.degree(p[-1])==2:
    a,b=H[p[-1]]
    p.append(a if b==p[-2] else b)
   used.add((p[-1],p[-2]))
   yield p

def complete(city,avoid,bld,main,roads,existing):
 # A lane needs room for the S9T plus the kerb, trees and a turning margin.
 # Keep previously reviewed driveways and all regular streets intact.
 base=main+existing
 index=STRtree(base)
 walls=union_all(avoid)
 outside=city.buffer(-.28).difference(walls.buffer(3.25,quad_segs=4))
 prepare(outside)
 hard=city.buffer(-.12).difference(walls.buffer(3.015,quad_segs=6))
 prepare(hard)
 strip=union_all([q.buffer(r['w']/2+6,quad_segs=3)for q,r in zip(main,roads)]+
                 [q.buffer(15.6,quad_segs=3)for q in existing])
 # Avoid centre lines in empty fields. The west gateway has its own forecourt.
 area=outside.difference(strip).intersection(union_all([b.buffer(32,quad_segs=3)for b in bld]))
 park=Polygon([(-773,-24),(-764,-196),(-702,-381),(-557,-493),(-290,-540),(-491,-330),(-557,-23)])
 area=area.difference(box(-800,-60,-759,-20)).difference(park.buffer(4))
 area=area.difference(box(25,-552,152,-370))
 H=trace(area)
 # Access links attach at skeleton nodes. Candidates follow the shortest
 # clear perpendicular or extend a previous dead end along its axis.
 candidates=[]
 old=len(main)
 for p,k in H.degree:
  if k==2 and (p[0]%6 and p[1]%6):continue
  u=Point(p)
  for j in sorted(index.query(u,predicate='dwithin',distance=33)):
   street=base[j]
   s=street.project(u)
   foot=street.interpolate(s)
   D=u.distance(foot)
   if D<8:continue
   end=min(s,street.length-s)<.04 and j>=old
   if j<old and D<roads[j]['w']/2+4.9:continue
   if k==2 and D>24 and not end:continue
   dx,dz=(foot.x-u.x)/D,(foot.y-u.y)/D
   # Slight overshoot ensures the junction survives decimal rounding.
   q=(foot.x,foot.y) if end else (round(foot.x+.032*dx,4),round(foot.y+.032*dz,4))
   l=LineString([p,q])
   if not hard.covers(l):continue
   if any(i!=j for i in index.query(l,predicate='intersects')):continue
   straight=0
   for n in H[p]:
    a,b=n[0]-p[0],n[1]-p[1]
    straight=max(straight,-(dx*a+dz*b)/math.hypot(a,b))
   score=D-7*end-5*(k==1)-2*(k>2)-4*straight
   candidates.append((score,p,q,j))
 # One principal road access per frontage. Internal links may be closer.
 chosen=[];anchor=set()
 for score,p,q,j in sorted(candidates):
  if p in anchor or any(math.dist(q,v)<(54 if j<old and i<old else 30 if j>=old and i>=old else 23)
                      or math.dist(p,u)<16 for u,v,i in chosen):continue
  chosen.append((p,q,j));anchor.add(p)
 # Keep connected cycles and genuinely useful approaches to rows of homes.
 # Remove branches near junctions where the skeleton only traces corners.
 ends=set()
 for p,q,j in chosen:
  H.add_edge(p,q);ends.add(q)
 G=nx.Graph()
 for nodes in nx.connected_components(H):
  if not ends.isdisjoint(nodes) and len(nodes)>20:G.update(H.subgraph(nodes))
 for _ in range(24):
  remove=[]
  for p in chains(G):
   if G.degree(p[0])!=1 or p[0] in ends:continue
   if len(p)<32 or LineString(p).length<34:remove.extend(p[:-1])
  if not remove:break
  G.remove_nodes_from(remove)
 # Suppress tiny pixel artefacts and empty ribbons in narrow shapes.
 for c in list(nx.connected_components(G)):
  E=ends.intersection(c)
  if len(E)==0 or (len(c)<38 and len(E)<2):G.remove_nodes_from(c)
 # Retain a continuous network while removing the short repeated
 # circuits around individual blocks. Prefer straight, longer corridors.
 net=nx.Graph()
 for p in chains(G):
  u,v=p[0],p[-1]
  if u==v:continue
  L=LineString(p).length
  if net.has_edge(u,v) and net[u][v]['length']<=L:continue
  net.add_edge(u,v,points=p,length=L)
 for u,v,d in sorted(net.edges(data=True),key=lambda t:-t[2]['length']/math.dist(t[0],t[1])+.005*t[2]['length']):
  if min(net.degree(u),net.degree(v))<2:continue
  if max(net.degree(u),net.degree(v))==2:continue
  net.remove_edge(u,v)
  threshold=248 if min(net.degree(u),net.degree(v))>=2 else 145
  if v not in nx.single_source_dijkstra_path_length(net,u,cutoff=threshold-.6*d['length'],weight='length'):
   net.add_edge(u,v,**d)
 # Remove redundant dangling arms left after reducing small loops.
 G=nx.Graph()
 for u,v,d in net.edges(data=True):nx.add_path(G,d['points'])
 for _ in range(20):
  remove=[]
  for p in chains(G):
   if G.degree(p[0])!=1 or p[0] in ends:continue
   if len(p)<40 or (len(p)<56 and len(set(p).intersection(ends))):remove.extend(p[:-1])
  if not remove:break
  G.remove_nodes_from(remove)
 # Simplify each chain with a strict line-of-sight check. Long stretches
 # stay straight, including at the join with a through street.
 def fit(p):
  if len(p)<3:return p
  q=LineString(p)
  for e in [3.8,2,1,.6]:
   line=q.simplify(e,preserve_topology=False)
   if hard.covers(line):return list(line.coords)
  i=len(p)//2
  return fit(p[:i+1])[:-1]+fit(p[i:])
 out=[]
 for p in chains(G):
  if p[0]==p[-1] and len(p)<15:continue
  i=1 if p[0] in ends else 0
  j=len(p)-1 if p[-1] in ends else len(p)
  v=p[:i]+fit(p[i:j])+p[j:]
  l=LineString(v)
  if hard.covers(l):out.append(l)
 return out
