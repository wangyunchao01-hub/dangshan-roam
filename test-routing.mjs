// Independent exhaustive projection on the actual streets. Subdividing a
// straight segment at junctions must not change its nearest point.
import assert from 'node:assert/strict'
import {network} from './src/region.js'
import {nearest,nearestMain,surfaceRoad,containsRoad,route} from './src/routes.js'
const eps=1e-6
const length=p=>p.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-p[i][0],z-p[i][1]),0)
function exhaustive(x,z){
  let d2=Infinity,px,pz,main=Infinity,depth=-Infinity
  for(const {p,w,kind} of network){
    for(let i=1;i<p.length;i++){
      const [u,v]=p[i-1],dx=p[i][0]-u,dz=p[i][1]-v
      const l=dx*dx+dz*dz
      if(l<=1e-7)continue
      const t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/l))
      const X=u+t*dx,Z=v+t*dz,D=(X-x)**2+(Z-z)**2
      if(kind!=='estate')main=Math.min(main,D)
      depth=Math.max(depth,w*.5-Math.sqrt(D))
      if(D<d2){d2=D;px=X;pz=Z}
    }
  }
  return [px,pz,Math.sqrt(d2),Math.sqrt(main),depth]
}
let seed=602242
const random=()=>((seed=seed*1664525+1013904223>>>0)/4294967296)
const points=network.flatMap(r=>r.p)
const fixtures=Array.from({length:2400},()=>[random()*5400-2700,random()*4100-2050])
for(const [x,z] of points.concat(fixtures)){
  const [u,v,d,main,depth]=exhaustive(x,z),r=nearest(x,z),surface=surfaceRoad(x,z)
  assert(Math.abs(surface.road.w*.5-surface.d-depth)<eps)
  assert(Math.abs(nearestMain(x,z).d-main)<eps)
  for(const pad of [-.2,0,2.8])if(Math.abs(depth+pad)>eps)assert.equal(containsRoad(x,z,pad),depth+pad>=0)
  assert(Math.abs(d-r.d)<eps&&Math.hypot(r.x-u,r.z-v)<eps,'projection mismatch at '+[x,z])
}
for(const [x,z] of fixtures.slice(0,240)){
  const there=route(x,z,0,0),back=route(0,0,x,z)
  assert(there.length&&back.length)
  assert(Math.abs(length(there)-length(back))<eps)
}
const start=performance.now()
let checksum=0
for(let i=0;i<100000;i++)checksum+=nearest(...fixtures[i%fixtures.length]).d
assert(Number.isFinite(checksum))
console.log(network.length+' 条路，'+(points.length+fixtures.length)+' 个投影与穷举一致，10 万次查找 '+Math.round(performance.now()-start)+' ms')

// Build a separate 40 × 40 orthogonal grid to exercise crossing splits,
// heap updates, target cache eviction, a 2 m connector and isolated roads.
// The test runs in its own process. Always restore the original network.
const original=network.slice()
try{
  network.length=0
  const add=(a,b)=>network.push({p:[a,b],w:4})
  for(let k=0;k<40;k++){
    add([0,k*10],[390,k*10])
    add([k*10,0],[k*10,390])
  }
  add([392,211],[430,211])
  add([500,211],[540,211])
  const grid=await import('./src/routes.js?grid')
  assert.equal(grid.nearest(0,0).road,network[0])
  assert.deepEqual(grid.route(0,0,0,0),[[0,0]])
  assert.deepEqual(grid.route(0,0,500,211),[])
  assert(Math.abs(length(grid.route(0,0,430,211))-641)<eps)
  for(let i=0;i<500;i++){
    const x=random()*390,z=random()*390,X=Math.floor(random()*40)*10,Z=Math.floor(random()*40)*10
    // Moving between perpendicular streets needs only one right-angle turn.
    const path=grid.route(x,Z,X,z)
    assert(path.length&&Math.abs(length(path)-Math.abs(x-X)-Math.abs(z-Z))<eps)
  }
  console.log('1,600 个网格路口，500 条已知最短路径、接缝及断路通过')
}finally{
  network.length=0
  network.push(...original)
}
