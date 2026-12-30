import assert from 'node:assert/strict'
import {cityTraffic} from './src/city-traffic.js'
import {touch} from './src/jt-traffic.js'
import {surfaceRoad} from './src/routes.js'
import {move} from './src/geom.js'
import {bakeWalks} from './src/city-walks.js'
import {addParked} from './src/parked.js'
import {check,blocked,parkedCollisions} from './src/physics.js'
import {schools} from './src/satellites.js'

const staticCars=addParked({add(){}})
parkedCollisions(staticCars)
const flow=cityTraffic()
let hits=0,margin=Infinity
for(const t of flow.tracks){
 const {x,z}=t.pose(0),end=t.pose(t.len-.1)
 assert(Math.hypot(x-end.x,z-end.z)<.12)
 for(const q of t.samples){
  assert(!check(q.x,q.z,q.a),t.name+' '+q.i)
  for(const r of [-1.39,1.39])for(const s of [-.87,.87]){
   const p=surfaceRoad(...move(q.x,q.z,q.a,r,s))
   margin=Math.min(margin,p.road.w/2-p.d)
  }
  hits++
 }
}
assert(margin>.25)
console.log('全城车流',flow.tracks.length,'条闭合线路',flow.cars.length,'辆背景车',staticCars.length,'辆停放车辆',hits,'个路面采样点，轮胎距路边最小余量',margin.toFixed(2),'米')
for(const hz of [15,30,60]){
 const sim=cityTraffic(),s={x:-63,z:2.6,a:.013}
 const siteTests=[[s,hz===15?220:50],[{x:0,z:0,a:1.57,walk:true,park:{x:87,z:4,a:0}},45],
  ...schools.map(t=>[{x:t.center[0],z:t.center[1],a:0},15])]
 let yielded=false
 for(const [driver,seconds] of siteTests){
  for(let i=0;i<seconds*hz;i++){
   sim.advance(driver,1/hz)
   assert(!sim.blocks(driver.x,driver.z,driver.a,!!driver.walk))
   if(i%Math.max(1,hz/15))continue
   const grid=new Map()
   for(const v of sim.cars){
    if(!sim.inView(v))continue
    assert(Number.isFinite(v.speed+v.x+v.z+v.a))
    if(v.braking&&Math.hypot(v.x-driver.x,v.z-driver.z)<10)yielded=true
    const X=Math.floor(v.x/8),Z=Math.floor(v.z/8)
    for(let x=X-1;x<=X+1;x++)for(let z=Z-1;z<=Z+1;z++){
     const items=grid.get(x*4096+z)
     if(items)for(const w of items)assert(!touch(v,w.x,w.z,w.a,false),[hz,i,v.index,w.index,v.x,v.z].join(' '))
    }
    const key=X*4096+Z
    if(!grid.has(key))grid.set(key,[])
    grid.get(key).push(v)
   }
  }
 }
 assert(yielded)
 sim.advance({...s,cruise:{}},1/hz)
 assert(!sim.cars.some(sim.inView))
 console.log(hz+' Hz · 路口交会、跟车、切换校区与自动巡游通过')
}
const paths=bakeWalks(),stats={}
for(const [tag,y,half,spans]of paths){
 stats[tag]=(stats[tag]||0)+1
 for(const [x,z,dx,dz,n]of spans){
  assert(Number.isFinite(y+half+x+z+dx+dz+n))
  for(let i=0;i<n;i+=5){
   for(const side of [-.37,.37])assert(!blocked(x+dx*.5*i-side*dz,z+dz*.5*i+side*dx,.285),tag)
  }
 }
}
assert(Object.keys(stats).length>=5)
console.log('可供行人选择的连续步行段',stats)
