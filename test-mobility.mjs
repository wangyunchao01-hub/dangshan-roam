import assert from 'node:assert/strict'
import {arches,bridgeHeight} from './src/arches.js'
import {boatClear,lap,startVoyage,nearVault} from './src/navigation-water.js'
import {place,step,parkedCollisions,check} from './src/physics.js'
import {addParked} from './src/parked.js'
import {startSchoolCruise} from './src/citydrive.js'
parkedCollisions(addParked({add(){}}))
for(const b of arches){
 let grade=0
 for(let i=-106;i<106;i+=.05){
  const h=u=>{const [x,,z]=b.at(u,0,0);return bridgeHeight(x,z)}
  grade=Math.max(grade,Math.abs(h(i+.05)-h(i))/.05)
 }
 assert(grade<.05)
 for(const sign of [-1,1]){
  for(let v=-b.width-4;v<=b.width+4;v+=.15)for(const u of [0,3,5]){
   const [x,,z]=b.at(sign*u,v,0)
   for(const ride of ['speedboat','launch'])assert(boatClear(x,z,b.a+sign*Math.PI/2,ride),[b.name,u,v,ride])
  }
  for(let i=-b.half;i<=b.half;i+=.15){
   const [x,,z]=b.at(i,sign*2.6,0)
   assert(!check(x,z,b.a+(sign===1?0:Math.PI)),[b.name,'bridge drive',i])
  }
 }
 console.log(b.name,'grade',grade,'width',2*b.span,'height',b.vault(0)+1.21,'height @ ±5m',b.vault(5)+1.21)
}
for(const transport of ['speedboat','launch']){
 const s={transport,dist:0},pass=new Set()
 startVoyage(s)
 for(let i=0;s.cruise&&i<100000;i++){
  step(s,new Set(),.009)
  const b=nearVault(s.x,s.z)
  if(b)pass.add(b.name)
 }
 assert.equal(s.completed,'sailed');assert.equal(pass.size,4);assert(Math.abs(s.dist-lap)<.2);console.log(transport,pass,s.dist)
}
const s={dist:0},none=new Set()
startSchoolCruise(s,(...p)=>place(s,...p),true)
let closest=Infinity
for(let i=0;i<120000&&s.cruise;i++){
 step(s,none,.009)
 closest=Math.min(closest,Math.hypot(s.x+1193,s.z-96))
}
assert.equal(s.completed,'secondDone');assert(closest<7&&Math.hypot(s.x+1218,s.z+1261)<6);console.log('老二中至新二中',closest,s.x,s.z,s.dist)
