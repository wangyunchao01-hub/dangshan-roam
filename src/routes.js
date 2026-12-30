import {network} from './region.js'

// All coordinates are scene metres, with +X east and +Z south.
const EPS=1e-7, MAX_GAP=3
const segments=[], links=[], nodes=[], connectors=[]
const ends=new Map()
for(const road of network){
  const start=segments.length
  for(let i=1;i<road.p.length;i++){
    const [x,z]=road.p[i-1], [u,v]=road.p[i]
    const dx=u-x, dz=v-z, len2=dx*dx+dz*dz
    if(len2>EPS)segments.push({road,x,z,dx,dz,len2,a:Math.atan2(dz,dx),cuts:[0,1]})
  }
  if(segments.length>start)ends.set(road,[segments[start],segments.at(-1)])
}

// Immutable bounding-volume tree over *whole* segments. Even when the
// observer is well outside the city, a box can be skipped only if every
// segment in it is farther away than our best projection.
function spatialIndex(edges){
  edges.forEach((edge,id)=>{edge.id=id})
  function split(list){
    let left=Infinity, right=-Infinity, top=Infinity, bottom=-Infinity, radius=0
    for(const {x,z,dx,dz,road} of list){
      radius=Math.max(radius,road.w*.5)
      left=Math.min(left,x,x+dx); right=Math.max(right,x,x+dx)
      top=Math.min(top,z,z+dz); bottom=Math.max(bottom,z,z+dz)
    }
    const node={left,right,top,bottom,radius}
    if(list.length<=7)node.items=list
    else{
      list.sort(right-left>bottom-top
        ?(a,b)=>a.x+a.dx*.5-(b.x+b.dx*.5)
        :(a,b)=>a.z+a.dz*.5-(b.z+b.dz*.5))
      const mid=list.length>>1
      node.l=split(list.slice(0,mid))
      node.r=split(list.slice(mid))
    }
    return node
  }
  return split(edges.slice())
}

function boxDistance(x,z,b,surface){
  const dx=Math.max(0,b.left-x,x-b.right),dz=Math.max(0,b.top-z,z-b.bottom)
  const d2=dx*dx+dz*dz
  return surface?Math.sqrt(d2)-b.radius:d2
}

function project(x,z,root,exclude,surface=false){
  let edge,t,px,pz,distance2=Infinity,best=Infinity
  function visit(b){
    if(b.items){
      for(const e of b.items){
        if(e.road===exclude)continue
        const f=Math.max(0,Math.min(1,((x-e.x)*e.dx+(z-e.z)*e.dz)/e.len2))
        const u=e.x+f*e.dx,v=e.z+f*e.dz
        const d2=(u-x)**2+(v-z)**2
        const cost=surface?Math.sqrt(d2)-e.road.w*.5:d2
        // Ties at intersections retain the original order, as with a full scan.
        if(cost<best||(cost===best&&edge&&e.id<edge.id)){
          edge=e;t=f;px=u;pz=v;best=cost;distance2=d2
        }
      }
      return
    }
    const dl=boxDistance(x,z,b.l,surface),dr=boxDistance(x,z,b.r,surface)
    if(dl<=dr){
      if(dl<=best)visit(b.l)
      if(dr<=best)visit(b.r)
    }else{
      if(dr<=best)visit(b.r)
      if(dl<=best)visit(b.l)
    }
  }
  visit(root)
  return {edge,t,x:px,z:pz,d:Math.sqrt(distance2)}
}

// Split at geometric intersections even when neither source has a vertex there.
const rawIndex=spatialIndex(segments)
function intersect(a,b){
  const cross=a.dx*b.dz-a.dz*b.dx
  if(Math.abs(cross)<EPS)return
  const dx=b.x-a.x, dz=b.z-a.z
  const t=(dx*b.dz-dz*b.dx)/cross, u=(dx*a.dz-dz*a.dx)/cross
  if(t < -EPS||u < -EPS||t > 1+EPS||u > 1+EPS)return
  if(t>EPS&&t<1-EPS)a.cuts.push(t)
  if(u>EPS&&u<1-EPS)b.cuts.push(u)
}
const pad=2*EPS*Math.max(rawIndex.right-rawIndex.left,rawIndex.bottom-rawIndex.top)
function splitCrossings(a,box){
  if(Math.max(a.x,a.x+a.dx)+pad<box.left||Math.min(a.x,a.x+a.dx)-pad>box.right||
     Math.max(a.z,a.z+a.dz)+pad<box.top||Math.min(a.z,a.z+a.dz)-pad>box.bottom)return
  if(box.items){
    for(const b of box.items)if(b.id<a.id)intersect(a,b)
  }else{
    splitCrossings(a,box.l)
    splitCrossings(a,box.r)
  }
}
for(const e of segments)splitCrossings(e,rawIndex)

// Some side streets stop just short of a junction. Include the short missing
// piece in route length and geometry, except where the street overshoots.
for(const [r,tails] of ends){
  for(const end of [0,1]){
    const [x,z]=end?r.p.at(-1):r.p[0]
    const hit=project(x,z,rawIndex,r)
    if(hit.d>MAX_GAP)continue
    const tail=tails[end]
    if(hit.d>EPS&&tail.cuts.some(t=>t>0&&t<1&&Math.abs(t-end)*Math.sqrt(tail.len2)<=MAX_GAP))continue
    hit.edge.cuts.push(hit.t)
    if(hit.d>EPS)connectors.push([[x,z],[hit.x,hit.z]])
  }
}

// Search all metre buckets touched by the tolerance box. The final comparison
// always uses the unsnapped coordinates, including at bucket boundaries.
const buckets=new Map()
function node(x,z){
  let id=Infinity
  for(let i=Math.floor(x-EPS);i<=Math.floor(x+EPS);i++){
    for(let j=Math.floor(z-EPS);j<=Math.floor(z+EPS);j++){
      const list=buckets.get(i*8192+j)
      if(list)for(const k of list){
        const [u,v]=nodes[k]
        if(Math.abs(x-u)<EPS&&Math.abs(z-v)<EPS&&k<id)id=k
      }
    }
  }
  if(id!==Infinity)return id
  const key=Math.floor(x)*8192+Math.floor(z)
  if(!buckets.has(key))buckets.set(key,[])
  buckets.get(key).push(nodes.length)
  return nodes.push([x,z])-1
}
for(const s of segments){
  let first=node(s.x,s.z)
  for(const t of s.cuts.sort((a,b)=>a-b)){
    const last=node(s.x+s.dx*t,s.z+s.dz*t)
    if(first===last)continue
    const [x,z]=nodes[first],[u,v]=nodes[last],dx=u-x,dz=v-z
    links.push({first,last,x,z,dx,dz,len2:dx*dx+dz*dz,road:s.road,a:s.a})
    first=last
  }
}
const gaps=connectors.map(([p,q])=>[node(...p),node(...q)])
const streets=spatialIndex(links)
// Preserve road IDs for equal-distance ties in the full street tree.
const majorLinks=links.filter(e=>e.road.kind!=='estate').map(e=>({...e}))
const mainStreets=majorLinks.length?spatialIndex(majorLinks):streets
const length=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])
const graph=nodes.map(()=>[])
function join(i,j){
  const distance=length(nodes[i],nodes[j])
  graph[i].push({id:j,distance})
  graph[j].push({id:i,distance})
}
for(const {first,last} of links)join(first,last)
for(const [i,j] of gaps)join(i,j)

// Compute shortest paths backwards from a requested destination junction.
// A moving car can reuse both endpoint trees of the same destination street.
// Only the distance and next hop of each junction are retained for each tree.
const cache=new Map(), capacity=64
const heap=new Int32Array(nodes.length), position=new Int32Array(nodes.length)
function pathsTo(target){
  const cached=cache.get(target)
  if(cached){
    cache.delete(target)
    cache.set(target,cached)
    return cached
  }
  const dist=new Float64Array(nodes.length).fill(Infinity)
  const next=new Int32Array(nodes.length).fill(-1)
  let size=0
  position.fill(-1)
  function set(index,id){
    heap[index]=id
    position[id]=index
  }
  function lower(id,d){
    dist[id]=d
    let at=position[id]===-1?size++:position[id]
    while(at>0){
      const parent=(at-1)>>1
      if(dist[heap[parent]]<=d)break
      set(at,heap[parent])
      at=parent
    }
    set(at,id)
  }
  function pop(){
    const id=heap[0],last=heap[--size]
    position[id]=-1
    if(size>0){
      let at=0
      while(at*2+1<size){
        let child=at*2+1
        if(child+1<size&&dist[heap[child+1]]<dist[heap[child]])child++
        if(dist[last]<=dist[heap[child]])break
        set(at,heap[child])
        at=child
      }
      set(at,last)
    }
    return id
  }
  lower(target,0)
  while(size){
    const i=pop()
    for(const {id,distance} of graph[i]){
      const d=dist[i]+distance
      if(d<dist[id]){
        next[id]=i
        lower(id,d)
      }
    }
  }
  if(cache.size===capacity)cache.delete(cache.keys().next().value)
  const tree={dist,next}
  cache.set(target,tree)
  return tree
}

function result(p){
  return {x:p.x,z:p.z,a:p.edge.a,road:p.edge.road,d:p.d}
}
export function nearest(x,z){
  return result(project(x,z,streets))
}
export function nearestMain(x,z){
  return result(project(x,z,mainStreets))
}
// At a T-junction a narrow lane can have the nearest centreline even while
// the car is fully on the main road. Use signed distance to the kerb for
// ground height and vehicle physics; route snapping stays centreline-based.
export function surfaceRoad(x,z){
  return result(project(x,z,streets,undefined,true))
}
export function containsRoad(x,z,pad=0){
  const p=surfaceRoad(x,z)
  return p.d<=p.road.w*.5+pad
}
export function route(x,z,tx,tz){
  const a=project(x,z,streets), b=project(tx,tz,streets)
  const start=[a.x,a.z],end=[b.x,b.z]
  if(length(start,end)<EPS)return [start]
  if(a.edge===b.edge)return [start,end]
  let from,to,steps,best=Infinity
  const trees=[pathsTo(b.edge.first),pathsTo(b.edge.last)]
  for(const i of [a.edge.first,a.edge.last]){
    for(let k=0;k<2;k++){
      const j=k?b.edge.last:b.edge.first,tree=trees[k]
      const d=length(start,nodes[i])+tree.dist[i]+length(nodes[j],end)
      if(d<best){best=d;from=i;to=j;steps=tree.next}
    }
  }
  if(!Number.isFinite(best))return []
  const points=[start]
  const append=p=>{
    if(length(points.at(-1),p)>EPS)points.push([p[0],p[1]])
  }
  append(nodes[from])
  while(from!==to){
    from=steps[from]
    append(nodes[from])
  }
  append(end)
  return points
}
