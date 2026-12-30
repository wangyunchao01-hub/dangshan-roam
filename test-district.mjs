// Exercise the shipped collision geometry and navigation network, not mock roads.
import {nearLink} from './src/school-links.js'
import assert from 'node:assert/strict'
import district from './src/district.json' with {type:'json'}
import {inside,cityNetwork as network} from './src/region.js'
import {nearest,route,surfaceRoad} from './src/routes.js'
import {step,place,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'

parkedCollisions(addParked({add(){}}))
const {hypot,atan2,PI}=Math
const forward=new Set(['KeyW','ShiftLeft'])
const lerp=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t]
const dist=([x,z],[u,v])=>hypot(x-u,z-v)
const inCity=p=>inside(...p,district.limit)
const hub=[0,0]
assert.equal(network.filter(r=>r.kind!=='estate').length,59)
assert(network.filter(r=>r.kind==='estate').length>0)

function longest(r){
 let k=1
 for(let i=2;i<r.p.length;i++)if(dist(r.p[i-1],r.p[i])>dist(r.p[k-1],r.p[k]))k=i
 return [r.p[k-1],r.p[k]]
}
function pathBetween(a,b,inspect=false){
 const path=route(...a,...b)
 assert(path.length>1,'no path between '+a+' and '+b)
 assert(dist(path[0],a)<1e-6&&dist(path.at(-1),b)<1e-6,'route endpoint mismatch')
 let length=0
 for(let i=1;i<path.length;i++){
  const p=path[i-1],q=path[i],d=dist(p,q)
  assert(d>0&&Number.isFinite(d))
  length+=d
  if(!inspect)continue
  // Endpoints of short street connectors can be up to 3 m apart. Include
  // the midpoint even for a connector shorter than one inspection step.
  const samples=2*Math.ceil(d/32)
  for(let k=0;k<samples;k++){
   const y=lerp(p,q,k/samples)
   assert(inCity(y)&&nearest(...y).d<=1.501,'route left the street at '+y)
  }
 }
 assert(length>=dist(a,b)-1e-6)
 return length
}

let metres=0,segments=0
const samples=[]
for(const road of network){
 assert(road.p.length>=2&&road.w>0)
 samples.push(lerp(...longest(road),.5))
 for(let i=1;i<road.p.length;i++){
  const a=road.p[i-1],b=road.p[i],q=lerp(a,b,.5)
  assert(inCity(a)&&inCity(b))
  assert.equal(nearest(...q).road,road,'unreachable segment '+road.name+' '+i)
  const there=pathBetween(hub,q,true),back=pathBetween(q,hub)
  assert(Math.abs(there-back)<1e-5,road.name+' return distance')
  metres+=dist(a,b);segments++
 }
}
let pairs=0
for(const b of samples)for(const a of samples)if(a!==b){
 pathBetween(a,b)
 pairs++
}
console.log(network.length+' 条道路折线，'+segments+' 个连续线段，中心线 '+(metres/1000).toFixed(2)+' km。隅子口往返和 '+pairs+' 组跨路导航通过。')

// For each side, accelerate across the carriageway toward the outer guardrail.
// Several real roadside obstacles can stop a vehicle before the barrier.
// Retest at multiple positions and require direct limit hits on every side.
for(const name of ['梨都路','东升路','道北路','红山路']){
 const [a,b]=longest(district.roads.find(r=>r.name===name))
 const heading=atan2(b[1]-a[1],b[0]-a[0])-PI/2
 let limitStops=0
 for(let i=0;i<10;i++){
  const s={dist:0}
  // The access roads are now through junctions, tested in test-school-links.
  let t=(i+.5)/10
  if(nearLink(...lerp(a,b,t)))t-=.043
  assert(!nearLink(...lerp(a,b,t)))
  place(s,...lerp(a,b,t),heading)
  s.speed=29
  let first=null
  for(let k=0;k<240;k++){
   step(s,forward,1/120)
   assert(inCity([s.x,s.z]),name+' boundary leak')
   first??=s.impact
  }
  assert(first==='pole'||first==='limit',name+' should stop the outward drive')
  if(first==='limit')limitStops++
 }
 assert(limitStops>=3,name+' not enough barrier tests')
 console.log(name+' 10/10 次阻止越界，其中 '+limitStops+' 次直接触发外围护栏。')
}

// Test both directions at full throttle, including the old bridge-end caps.
// The endpoints lie well beyond the original island and the outer river bank.
for(const [name,outside,insidePoint] of [
 ['北关桥',[-25,-398],[-22,-288]],
 ['东关桥',[578,21],[463,8]],
 ['南关桥',[14,422],[14,305]],
 ['西关桥',[-624,0],[-499,0]]
]){
 for(const [from,to] of [[insidePoint,outside],[outside,insidePoint]]){
  const a=nearest(...from),b=nearest(...to)
  const direct=dist(from,to),drive={dist:0}
  const planned=pathBetween([a.x,a.z],[b.x,b.z],true)
  assert(planned<direct*1.08,name+' unexpected detour')
  place(drive,...from,atan2(to[1]-from[1],to[0]-from[0]))
  for(let i=0;i<1800&&drive.dist<direct;i++){
   step(drive,forward,1/120)
   assert(!drive.impact,name+' blocked by '+drive.impact+' at '+drive.x+','+drive.z)
   // Test the entire paved width at intersections, including narrow side streets.
   const road=surfaceRoad(drive.x,drive.z)
   assert(road.d<=road.road.w/2,name+' left the carriageway')
  }
  assert(dist([drive.x,drive.z],to)<4,name+' crossing incomplete')
 }
 console.log(name+' 双向驾驶和导航通过。')
}
