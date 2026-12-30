import {startCruise} from './src/cruise.js'
import {step,place,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'
import {nearest} from './src/routes.js'
import assert from 'node:assert/strict'
parkedCollisions(addParked({add(){}}))
for(let rate of [120,150,215]){
 let s={dist:0,pressed:new Set}
 startCruise(s,(...q)=>place(s,...q))
 let t=0,maxD=0
 while(s.cruise&&t<405){
  step(s,s.pressed,1/rate)
  let d=nearest(s.x,s.z).d
  maxD=Math.max(d,maxD);t+=1/rate
  if(s.impact)console.log('hit',s.impact,s.x,s.z)
 }
 console.log('test',rate,t,s.completed,s.x,s.z,s.dist,maxD)
 assert(s.completed==='done')
}
