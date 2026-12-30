import assert from 'node:assert/strict'
import {addParked} from './src/parked.js'
import {startSchoolCruise,schoolStart,schoolArrival} from './src/citydrive.js'
import {check,step,place,parkedCollisions,blocked} from './src/physics.js'
import {route,containsRoad} from './src/routes.js'
import {schoolLinks,guardrails,openFootway} from './src/school-links.js'
import {schools} from './src/satellites.js'
import {network} from './src/region.js'
import {eachLine,move} from './src/geom.js'
import {inside} from './src/inside.js'
import lanes from './src/lanes.json' with {type:'json'}
const {hypot,atan2}=Math
parkedCollisions(addParked({add(){}}))
for(const r of network)for(const q of [r.p[0],r.p.at(-1)])assert(route(...q,0,0).length,'断路 '+r.name)
for(const edge of guardrails)eachLine(edge,(x,z,u,v)=>assert(blocked((x+u)/2,(z+v)/2)),false)
const footway=openFootway(lanes.sidewalk[0]).flat().find(p=>inside(946,117,p))
assert(!inside(944,130,footway)&&inside(946,117,footway))
let count=0
for(const {p} of schoolLinks)for(const line of [p,[...p].reverse()]){
 eachLine(line,(x,z,u,v,a,d)=>{
  for(let t=0;t<=d;t+=.25){
   for(const off of [0,2.7,7]){
    const [m,n]=move(x,z,a,t,off)
    assert(containsRoad(m,n)&&!check(m,n,a),'行车受阻 '+[m,n])
   }
   assert(!blocked(...move(x,z,a,t,12.47),.45),'人行道受阻 '+[x,z])
   count++
  }
 },false)
}
console.log(network.length+' 条道路端点接入全图，连接路双向车道、步道及护栏通过，共 '+count+' 个断面')
const [fresh,old]=schools
// Walk a single continuous line in either direction using the actual input
// handler. Check the driveable lane as well, with the static parked fleet.
function walkLine(line){
 const s={x:line[0][0],z:line[0][1],walk:true,park:{x:-999,z:-999},shake:0},keys=new Set(['KeyW','ShiftLeft'])
 let len=0
 for(const [x,z]of line.slice(1)){
  const d=hypot(x-s.x,z-s.z)
  if(d<.001)continue
  len+=d;s.a=atan2(z-s.z,x-s.x)
  assert(!check(s.x,s.z,s.a))
  const n=Math.ceil(d/.09)
  for(let k=0;k<n;k++)step(s,keys,d/n/5.9)
  assert(hypot(x-s.x,z-s.z)<.01,'步行受阻 '+[x,z,s.x,s.z])
 }
 return len
}
for(const q of [schoolArrival,fresh.street.drive,old.street.drive]){
 const path=route(...schoolStart,...q)
 const metres=walkLine(path)
 assert(Math.abs(walkLine([...path].reverse())-metres)<.1)
 console.log('步行往返单程',metres.toFixed(2),'m')
}
for(const hz of [112,150,215]){
 const s={dist:0},keys=new Set(),gates=[[490,9],[932,126],[1062,171.5],[1426,216],[1806,259],[3647,-1048],[3668,-1363],[3816,-1334]]
 let jumps=0,t=0
 startSchoolCruise(s,(...p)=>{jumps++;place(s,...p)})
 while(s.cruise&&t<510){
  const {x,z}=s
  step(s,keys,1/hz);t+=1/hz
  assert(!s.impact&&containsRoad(s.x,s.z))
  assert(hypot(x-s.x,z-s.z)<22.1/hz)
  if(gates.length&&hypot(x-gates[0][0],z-gates[0][1])<7)gates.shift()
 }
 assert.equal(gates.length,0);assert.equal(jumps,1)
 assert.equal(s.completed,'schoolDone');assert.equal(s.speed,0)
 assert(s.dist>4816&&s.dist<4825)
 console.log('隅子口经老砀中至新砀中',hz,'Hz',s.dist.toFixed(1),'m',t.toFixed(1),'s')
}
