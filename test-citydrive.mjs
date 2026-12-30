import assert from 'node:assert/strict'
import {startCityCruise} from './src/citydrive.js'
import {step,place,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'
import {nearest,containsRoad} from './src/routes.js'

parkedCollisions(addParked({add(){}}))
const gates=[
 ['北关桥',-25,-334],['梨王阁对面',-25,-557],['砀山古城东侧',-25,-604],
 ['梨都路东段',561,-972],['东升路',932,126],['道北路',-867,830],['红山路',-1149,-19],
 ['梨都路西段',-475,-1185],['宴嬉路',306.9,-594.16],['东关桥',499,9],
 ['隅子口',0,0],['西关桥',-536,0],['内环路',-608,308],['南关桥',14,342],['隅子口',0,0]
]
for(const hz of [112,150,215]){
 const s={pressed:new Set(),dist:0}
 let jumps=0
 startCityCruise(s,(...args)=>{jumps++;place(s,...args)})
 assert(s.cruise.city)
 const start=[s.x,s.z]
 let passed=0,seconds=0,progress=0,maxOffset=0
 while(s.cruise&&seconds<1500){
  const {x,z}=s
  step(s,s.pressed,1/hz)
  seconds+=1/hz
  if(s.impact)assert.fail(s.impact+' at '+x+', '+z+' after '+s.dist+' m')
  // A tour may only relocate at the start. It never bypasses vehicle physics.
  assert(Math.hypot(s.x-x,s.z-z)<16.1/hz)
  if(s.cruise){
   assert(s.cruise.progress>=progress&&s.cruise.progress<=1)
   progress=s.cruise.progress
  }
  const road=nearest(s.x,s.z)
  assert(containsRoad(s.x,s.z),'off the road at '+x+','+z)
  maxOffset=Math.max(maxOffset,road.d)
  const gate=gates[passed]
  if(gate&&Math.hypot(x-gate[1],z-gate[2])<8)passed++
 }
 assert.equal(jumps,1)
 assert.equal(s.completed,'cityDone')
 assert.equal(passed,gates.length,'missing '+gates[passed]?.[0])
 assert.equal(s.speed,0)
 assert(progress>.9999)
 assert(Math.hypot(s.x-start[0],s.z-start[1])<1)
 assert(s.dist>14235&&s.dist<14275)
 console.log('全城巡游',hz+' Hz',Math.round(s.dist)+' m',seconds.toFixed(1)+' s',
   '通过 '+passed+' 个检查点，车心最大偏移 '+maxOffset.toFixed(2)+' m')
}
