import assert from 'node:assert/strict'
import {trafficModel,lanePoint} from './src/jt-traffic.js'
import {place} from './src/physics.js'
import {jtWeight} from './src/jt-mode.js'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
for (const hz of [15,30,60]){
 const flow=trafficModel(),s={}
 place(s,182,-653,.438)
 const behind=flow.cars.find(v=>v.sign===1&&v.m<1380&&v.m>1350)
 let closest=Infinity
 for(let i=0;i<145*hz;i++){
  flow.advance(s,1/hz)
  for(const v of flow.cars){
   assert.ok(Number.isFinite(v.x+v.z+v.a+v.speed))
   if(!flow.inView(v))continue
   for(const o of flow.cars)if(v.sign===o.sign&&o!==v)closest=Math.min(closest,dist(o,v))
   assert.ok(!flow.blocks(s.x,s.z,s.a))
  }
 }
 assert.ok(closest>5.5)
 assert.ok(behind.braking&&behind.speed<.005&&dist(behind,s)>8.9&&dist(behind,s)<9.6)
 assert.ok(flow.blocks(behind.x,behind.z,behind.a))
 assert.ok(flow.blocks(behind.x,behind.z,behind.a,true))
 const off=flow.cars.find(v=>!jtWeight(v.x,v.z))
 assert.ok(!flow.blocks(off.x,off.z,off.a))
 s.walk=true;s.park={...s};Object.assign(s,lanePoint(1401,-1))
 for(let i=0;i<50*hz;i++)flow.advance(s,1/hz)
 assert.ok(flow.cars.some(o=>o.sign===-1&&o.braking&&dist(o,s)>4&&dist(o,s)<5))
 assert.ok(!flow.blocks(s.x,s.z,s.a,true))
 s.walk=false;s.x=160;s.z=-490
 for(let i=0;i<hz*4;i++)flow.advance(s,1/hz)
 assert.ok(behind.speed>5)
 s.cruise={}
 flow.advance(s,1/hz)
 assert.equal(flow.cars.filter(flow.inView).length,0)
 console.log(hz+' Hz · 停车跟随、行人让行、重新起步和样区边界通过，同向最小中心距 '+closest.toFixed(2)+' 米')
}
