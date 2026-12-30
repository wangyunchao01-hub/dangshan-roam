// Continuous low-speed keypad driving between all three 帝景水岸 entrances.
// No warps or per-corner corrections to the simulated position or yaw.
import {step,parkedCollisions}from './src/physics.js'
import {move} from './src/geom.js'
import {addParked} from './src/parked.js'
import {route,containsRoad} from './src/routes.js'
import courts from './src/compounds.json' with {type:'json'}
import assert from 'node:assert/strict'
const {hypot,cos,sin,atan2,min,max,abs}=Math
parkedCollisions(addParked({add(){}}))
const gates=courts.gates.filter(g=>g[5].includes('帝景水岸'))
assert.equal(gates.length,3)
for(const A of gates)for(const B of gates)if(A!==B)for(const via of (A!==gates[0]&&B!==gates[0]?[false,true]:[false])){
 const start=move(A[0],A[1],A[2],-6),end=move(B[0],B[1],B[2],-6)
 const v={x:start[0],z:start[1],a:A[2],dist:0,shake:0,steer:0,speed:0}
 const mid=[751.502,-808.183]
 const path=via?[...route(...start,...mid).slice(0,-1),...route(...mid,...end)]:route(...start,...end)
 v.a=atan2(path[1][1]-path[0][1],path[1][0]-path[0][0])
 assert(path.length>=3)
 const points=[]
 for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,w]=path[i]
  const N=Math.ceil(hypot(u-x,w-z)*3)
  for(let j=0;j<N;j++)points.push([x+(u-x)*j/N,z+(w-z)*j/N])
 }
 points.push(end)
 const dist=([x,z])=>hypot(x-v.x,z-v.z)
 let i=0,error=0
 for(let frame=0;frame<40000&&dist(end)>1.2;frame++){
  if(frame%3===0){
   let lim=min(points.length,i+12)
   for(let j=i+1;j<lim;j++)if(dist(points[j])<dist(points[i]))i=j
  }
  error=max(error,dist(points[i]))
  let j=i
  while(j+1<points.length&&dist(points[j])<6.4)j++
  const [x,z]=points[j],delta=atan2(z-v.z,x-v.x)-v.a
  const desired=atan2(6.1*sin(delta),dist(points[j]))
  const pressed=new Set(v.speed<3.15?['KeyW']:[])
  if(abs(desired-v.steer*.48)>.026)pressed.add(desired>v.steer*.48?'KeyD':'KeyA')
  step(v,pressed,1/120)
  assert(!v.impact&&containsRoad(v.x,v.z,.03),'overshoot '+[v.impact,v.x,v.z,i,error])
 }
 assert(dist(end)<1.21,'missed exit')
 console.log('帝景水岸',gates.indexOf(A),gates.indexOf(B),v.dist.toFixed(1),'m, max error',error.toFixed(2))
}
