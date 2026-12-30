import assert from 'node:assert/strict'
import {S9T} from './src/vehicle.js'
import {gatePosts,westPosts} from './src/paifang.js'
import {move} from './src/geom.js'
import {step,parkedCollisions} from './src/physics.js'
import {route} from './src/routes.js'
import {addParked} from './src/parked.js'
import d from './src/district.json' with {type:'json'}
parkedCollisions(addParked({add(){}}))
for(const [name,[x,z,a],fn]of [['北关',d.gate,gatePosts],['西关',d.gateWest,westPosts]]){
const posts=fn(x,z,a)
assert.equal(posts.length,16)
let trials=0
for(let sign of [-1,1])for(let side of [0,1.8,-1.8,2.86,-2.86,4.65,-4.65]){
 const [X,Z]=move(x,z,a,sign*-17,side)
 const s={x:X,z:Z,a:a+(sign===1?0:Math.PI),walk:false,steer:0,speed:6,dist:0,shake:0}
 const keys=new Set(['KeyW'])
 for(let t=0;t<900&&s.dist<34&&!s.impact;t++)step(s,keys,.008)
 if(Math.abs(side)>4){
  assert.equal(s.impact,'pole');assert(s.dist<13&&s.dist>10)
 }else{
  assert(!s.impact&&s.dist>=34,'gateway lane obstructed')
 }
 trials++
}
const path=route(...move(x,z,a,-41),...move(x,z,a,24))
const len=path.slice(1).reduce((s,[x,z],i)=>s+Math.hypot(x-path[i][0],z-path[i][1]),0)
assert(len>64&&len<66)
console.log(S9T.name,name,'牌楼双向 10 次通过，4 次正对柱脚触发拦截。穿行导航长度',len.toFixed(1),'米')
}
