// Run with node test-compounds.mjs after regenerating the district and compounds.
import assert from 'node:assert/strict'
import compounds from './src/compounds.json' with {type:'json'}
import {move} from './src/geom.js'
import {entranceApproach,parkedCollisions,step,cast} from './src/physics.js'
import {addParked} from './src/parked.js'
import {containsRoad,nearest,route} from './src/routes.js'
import {S9T} from './src/vehicle.js'
import {Vector3} from 'three'

const {gates,walls,stops}=compounds
const {atan2,hypot,min,PI}=Math
const gas=new Set(['KeyW']),coast=new Set()
const start=nearest(-40,-.5) // 隅子口 on the road network
const failures=[]
const format=(x,z)=>'('+x.toFixed(2)+', '+z.toFixed(2)+')'
const vehicle=(x,z,a,speed=0)=>({x,z,a,speed,walk:false,steer:0,shake:0,dist:0})
parkedCollisions(addParked({add(){}}))
assert(gates.length&&gates.length===stops.length&&compounds.built.some(Boolean),'院落入口、实体门或地图落点缺失')

// The vehicle centre traverses the entire 12 m corridor. Trim the final
// integration step so the nose never tests an obstruction past the endpoint.
const setback=6,dt=1/90,epsilon=.001
function drive([x,z,a],sign,name){
 const from=move(x,z,a,-sign*setback),end=move(x,z,a,sign*setback)
 const s=vehicle(...from,sign>0?a:a+PI)
 const fail=why=>failures.push(name+(sign>0?' 进门':' 出门')+' '+format(s.x,s.z)+' '+why)
 for(let i=0;i<450&&s.dist<2*setback-epsilon;i++){
  const h=min(dt,(2*setback-s.dist)/(s.speed+6*dt))
  step(s,s.speed<5?gas:coast,h)
  if(s.impact)return fail('碰撞 '+s.impact)
  if(!containsRoad(s.x,s.z,.16))return fail('驶离路面')
 }
 if(!(hypot(s.x-end[0],s.z-end[1])<=epsilon))fail('未到达对侧')
}

function navigate(x,z,name){
 const path=route(start.x,start.z,x,z)
 if(path.length<2||!path.every(([u,v])=>Number.isFinite(u)&&Number.isFinite(v))){
  failures.push(name+' 隅子口导航不可达')
  return
 }
 const [u,v]=path.at(-1),snap=nearest(x,z)
 if(hypot(u-snap.x,v-snap.z)>.01||!containsRoad(x,z,.16))
  failures.push(name+' 导航终点偏离入口 '+format(u,v))
}

// Test the leading bumper at the rendered obstacle. Short probes avoid
// attributing a neighbouring tree or the opposite wall to this obstacle.
function contact(x,z,a,kind){
 const s=vehicle(...move(x,z,a,-S9T.length/2+.04),a,1)
 step(s,coast,dt)
 return s.impact===kind&&s.dist===0
}

import survey from './src/survey.json' with {type:'json'}
const added=new Set(['汽车站家属院西口','汽车站家属院东口','二车队家属院西北口','二车队家属院南口','东升国际东口','东升国际北口','时代广场中路北口','县医院老院区西北口','县医院老院区西侧','时代广场东北口','民族学校南侧','嘉泰步行街南侧','紫都双兴中央城北侧','香港商城北侧','香港商城南侧'])
assert.equal(survey.pending.length,0)
let kiosks=0
for(const [i,gate] of gates.entries()){
 const [x,z,a,w,type,label,side]=gate
 const name='入口 #'+i+' '+(label||'')+' '+format(x,z)
 assert([x,z,a,w].every(Number.isFinite)&&w>S9T.width&&
        [0,1,2,3].includes(type)&&[-1,0,1].includes(side),name+' 数据错误')
 const spawn=entranceApproach(gate)
 assert(spawn,name+' 无法落车')
 navigate(spawn[0],spawn[1],name+' 驾驶起点')
 if(added.has(label)){
  navigate(x,z,name)
  for(const sign of [-1,1])drive(gate,sign,name)
  assert(!compounds.marked[i]&&!compounds.built[i])
  added.delete(label)
 }
 if(!compounds.built[i])continue
 navigate(x,z,name)
 for(const sign of [-1,1]){
  drive(gate,sign,name)
  // Mirror the visible posts in compound.js, aiming a body radius inside the
  // post centre so the adjoining fence cannot conceal a missing post.
  const post=sign*(w/2+.37-1.0)
  if(![a,a+PI].some(angle=>contact(...move(x,z,a,0,post),angle,'pole')))
   failures.push(name+' 门柱未拦截车辆 '+sign)
 }
 if(side){
  kiosks++
  // Approach from the lane side, away from the entrance barrier.
  const face=side*(w/2+2.5-1.175)
  if(![1.81,2.24,1.55].some(t=>contact(...move(x,z,a,t,face),a+side*PI/2,'wall')))
   failures.push(name+' 岗亭未拦截车辆')
 }
}

for(const [title,i,fx,fz,distance] of stops){
 assert(title&&Number.isInteger(i)&&gates[i]&&[fx,fz,distance].every(Number.isFinite)&&distance>0,
        '地图入口无效 '+title)
 if(!compounds.built[i])continue
 const [x,z,a]=gates[i]
 // This is the centred spawn already driven through by drive(gate,+1).
 const [u,v]=move(x,z,a,-setback)
 navigate(u,v,title+' 驾驶起点')
 const snap=nearest(u,v)
 const lateral=Math.abs((x-snap.x)*Math.sin(a)-(z-snap.z)*Math.cos(a))
 if(lateral+S9T.width/2>gates[i][3]/2+.05)
  failures.push(title+' 导航落点偏出门洞，横向偏移 '+lateral.toFixed(2)+' 米')
}

let masked=0
for(const [i,[x,z,u,v]] of walls.entries()){
 assert([x,z,u,v].every(Number.isFinite)&&hypot(u-x,v-z)>.01,'无效院墙 #'+i)
 const a=atan2(v-z,u-x)+PI/2,m=(x+u)/2,n=(z+v)/2
 if(contact(m,n,a,'wall')||contact(m,n,a+PI,'wall'))continue
 // Inside tight corners the vehicle can touch a post on either side.
 // A short, horizontal camera ray only sees wall colliders.
 const [p,q]=move(m,n,a,-1),[r,s]=move(m,n,a,1)
 if(cast(p,q,1.05,new Vector3(r,1.05,s)))masked++
 else failures.push('院墙 #'+i+' '+format(m,n)+' 缺少碰撞')
}
for(const failure of failures.slice(0,30))console.error(failure)
assert.equal(failures.length,0,'院落通行或碰撞测试未通过')
const n=compounds.built.filter(Boolean).length
console.log(S9T.name+' 通过 '+n+' 处实体门，双向 '+2*n+
 ' 次。隅子口导航及 '+stops.length+' 个驾驶起点通过。检查 '+2*n+
 ' 根门柱、'+kiosks+' 座岗亭、'+walls.length+' 段院墙，其中 '+masked+' 段用近距射线复核。')

assert(!added.size);console.log('15 处接入口双向进出通过')
