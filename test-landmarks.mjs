import assert from 'node:assert/strict'
import {wen,jin,wenAt} from './src/market-plan.js'
import {landscapeAt,scenes,bridges,px,curb,square,station,gardenWater} from './src/landmark-plan.js'
import {addParked} from './src/parked.js'
import {startSchoolCruise,schoolStart} from './src/citydrive.js'
import {check,step,place,parkedCollisions,blocked,toggleWalk} from './src/physics.js'
import {route,containsRoad} from './src/routes.js'
import {eachLine,move} from './src/geom.js'
parkedCollisions(addParked({add(){}}))
const {hypot}=Math
for(const [name,,[x,z,a],[u,v]] of scenes){
 const path=route(...schoolStart,x,z)
 assert(path.length>1&&hypot(x-path.at(-1)[0],z-path.at(-1)[1])<3,name+'停车位置')
 assert.equal(check(x,z,a),null,name+'车辆受阻')
 assert(!blocked(u,v),name+'步行受阻')
}
for(let x=2652;x<=2711;x+=.25)assert(!blocked(x,-1186,.43),'西广场东西通道 '+x)
for(const x of [2681,2730,2779])for(let z=x===2681?-1231:-1151;z<=-1047;z+=.25)for(const off of [-4,0,4])assert(!blocked(x+off,z,.43),'金悦城纵巷 '+[x+off,z])
for(const z of [-1146,-1101,-1057])for(let x=2663;x<=2822;x+=.25)assert(!blocked(x,z,.43),'金悦城横巷 '+[x,z])
for(let z=17;z<132;z+=.25){
 assert(!blocked(wenAt(z),z,.43),'文化街步行 '+z)
 for(const off of [0,1.68,-1.68])assert(!check(wenAt(z)+off,z,scenes[6][2][2]),'文化街车辆 '+[z,off])
}
assert.equal(scenes.length,8)
assert.deepEqual(scenes.slice(-2).map(s=>s[0]),[wen.name,jin.name])
for(const [x,z]of [[2150,-603],[2044,-723],[2390,-821],[1901,-421]])assert.equal(landscapeAt(x,z),undefined)
for(const x of [1120,1500,1899,2150,2428])assert(!containsRoad(x,-550),'旧连接路仍存在 '+x)
assert.equal(landscapeAt(2480,-962),jin)
for(const area of [square,station,jin])for(const r of area.street.roads){
 let first=null,hits=0
 eachLine(r.p,(x,z,u,v,a,d)=>{
  for(let i=4;i<=d-4;i+=.5)for(const off of [0,2.7,-2.7]){
   const [m,n]=move(x,z,a,i,off),kind=check(m,n,a)
   if(kind){hits++;first??=[m,n,kind]}
  }
 },false)
 assert.equal(hits,0,r.name+'通行受阻 '+first)
}
// No swimming through the forecourt. Every bridge remains walkable
// even where the raised walkway crosses the perimeter of the pool.
assert(blocked(...px(557,971)))
assert(blocked(...px(600,499)))
for(const [a,b] of bridges){
 let over=0
 for(let j=0;j<=500;j++){
  const [x,z]=a.map((v,i)=>v+(b[i]-v)*j/500)
  if(gardenWater(x,z,1,false)){
   assert(!gardenWater(x,z,.34,true))
   over++
  }
 }
 assert(over>0)
}
const walk=(a,b)=>{
 const [x,z]=a,[u,v]=b,heading=Math.atan2(v-z,u-x),d=hypot(x-u,z-v),n=Math.ceil(d/.08)
 const s={x,z,walk:true,a:heading,shake:0,park:{x:0,z:0}}
 const keys=new Set(['KeyW','ShiftLeft'])
 for(let i=0;i<n;i++)step(s,keys,d/n/5.9)
 assert(hypot(u-s.x,v-s.z)<.01,'步行受阻 '+[u,v,s.x,s.z])
}
for(const path of [[px(642,206),px(641,325)],[px(641,325),px(617,600)]]){
 walk(...path);walk(...path.reverse())
}
console.log('八个机位进出、三个片区道路、五条水上通道与广场中轴步行通过')
for(const hz of [110,144,220]){
 const s={dist:0},keys=new Set(),gates=[[490,9],[932,126],[1096,-831],[1115,-1030],px(292,166)]
 let jumps=0,t=0
 startSchoolCruise(s,(...p)=>{jumps++;place(s,...p)},'square')
 while(s.cruise&&t<420){
  const {x,z}=s
  step(s,keys,1/hz);t+=1/hz
  assert(!s.impact&&containsRoad(s.x,s.z),'道路 '+[s.x,s.z,s.impact])
  assert(hypot(x-s.x,z-s.z)<15/hz)
  if(gates.length&&hypot(x-gates[0][0],z-gates[0][1])<8)gates.shift()
 }
 console.log('隅子口至梨花广场',hz,'Hz',s.dist.toFixed(1),'m',t.toFixed(1),'s',s.x,s.z,s.completed)
 assert.equal(gates.length,0);assert.equal(jumps,1)
 assert.equal(s.completed,'squareDone');assert.equal(s.speed,0)
 assert(hypot(s.x-curb[0],s.z-curb[1])<4.5)
 assert(s.x>1415)
 toggleWalk(s)
 assert(s.a>1.5&&s.a<1.9&&s.z>s.park.z)
 walk([s.x,s.z],px(641,325))
}
