// Offline pedestrian checks against the same grid used by driving and walking.
import assert from 'node:assert/strict'
import {walkSites,circuit,enterTrail} from './src/shore.js'
import {place,toggleWalk,step,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'
import data from './src/data.json' with {type:'json'}
import outer from './src/district.json' with {type:'json'}
import park from './src/parks.json' with {type:'json'}
import {fence,openGoalLines} from './src/pitch.js'
import lanes from './src/lanes.json' with {type:'json'}
import {yardTrees,trees} from './src/environment.js'
import {inside} from './src/region.js'
import {move} from './src/geom.js'
parkedCollisions(addParked({add(){}}))
const walk=new Set(['KeyW','ShiftLeft'])
function walkPath(points,park={x:1500,z:1600}){
 const [x,z]=points[0],s={walk:true,x,z,shake:0,speed:0,park}
 let length=0
 for(const [u,v] of points.slice(1)){
  s.a=Math.atan2(v-s.z,u-s.x)
  const D=Math.hypot(s.x-u,s.z-v),n=Math.ceil(D/5.9*120)
  for(let j=0;j<n;j++)step(s,walk,D/(n*5.9))
  if(Math.hypot(s.x-u,s.z-v)>.001)return {pass:false,stopped:[s.x,s.z],goal:[u,v],length}
  length+=D
 }
 return {pass:true,length}
}
const bar=fence(outer.field)
const gates=[[bar[2].slice(2),bar[3].slice(0,2)],[bar[4].slice(2),bar[5].slice(0,2)]]
function across([[x,z],[u,v]],r){
 const a=Math.atan2(v-z,u-x)
 return [-1,1].map(k=>[(x+u)/2-k*r*Math.sin(a),(z+v)/2+k*r*Math.cos(a)])
}
function both(path){
 let length=0
 for(const points of [path,path.toReversed()]){
  const result=walkPath(points)
  assert(result.pass,'obstruction '+JSON.stringify(result))
  length=result.length
 }
 return length
}
import survey from './src/survey.json' with {type:'json'}
const walks=Object.values(survey.ziwei.blocks).flatMap(b=>b.walks)
assert.equal(walks.length,53)
for(const points of walks)both(points)
console.log('紫薇公馆片区 53 处单元口至路边双向步行通过')
assert.equal(park.connections.length,9)
for(const [zone,name,w,line] of park.connections)both(line)
const trail=i=>park.paths[i][1]
const join=(...parts)=>parts.flat().filter(([x,z],i,l)=>!i||x!==l[i-1][0]||z!==l[i-1][1])
// Use both existing approaches through the two gates. The link alone is pedestrian.
both(join([[-1299.826,740.778],[-1247.5386,740.2211],[-1237.7593,746.4335]],park.connections[7][3],
 [[-1245,792],[-1240,792.5],[-1223.5689,791.8091],[-1211.185,832.242]]))
both(join([[-340.8255,804.8586]],park.connections[8][3]))
both(join(trail(43),trail(44)))
both(join(trail(4),trail(62),trail(5)))
both(join(park.connections[3][3],trail(9)))
both(join(park.connections[5][3],[[-296.9155,-531.221]],trail(40).slice(1)))
// West landing → island loop → north landing → waterfront → west landing.
for(const site of walkSites){
 const s={}
 enterTrail(s,site,(x,z)=>place(s,x,z),()=>toggleWalk(s))
 assert(s.walk&&Number.isFinite(s.park.x)&&Math.hypot(s.park.x-s.x,s.park.z-s.z)>5,site[1])
 assert(walkPath(site[3],s.park).pass,site[1]+' 起点停车阻断步道')
}
assert(circuit.some(([x,z])=>x===156&&z===-548),'北桥缺失')
const loopLength=both(circuit)
assert(loopLength>430&&loopLength<431)
assert.deepEqual(circuit.at(-1),circuit[0])
console.log('9 处步行接驳及 7 条跨段路线双向通过，嘉泰两桥环线',loopLength.toFixed(1),'米')
let timber=0,total=0
for(const [kind,points] of park.paths){
 total+=both(points)
 if(kind===3)timber++
}
assert(timber>=2)
console.log(park.paths.length+' 段园路，其中 '+timber+' 段木栈道，单程 '+Math.round(total)+' 米，逐段双向步行通过')

// Test all three unguarded shores, both ring windings. Boardwalks, if
// present at an edge midpoint, are legal destinations beyond the island.
let shoreTests=0
for(const poly of data.islets){
 let count=0
 for(const [j,q] of poly.entries()){
  const [a,b]=across([q,poly[(j+1)%poly.length]],2.25)
  if(inside(...a,poly)===inside(...b,poly))continue
  const path=inside(...a,poly)?[a,b]:[b,a],end=path[1]
  if(park.deck.some(([outer,...holes])=>inside(...end,outer)&&!holes.some(h=>inside(...end,h))))continue
  const r=walkPath(path)
  assert(!r.pass&&inside(...r.stopped,poly),'island shore leak at '+end)
  count++
 }
 assert(count>0)
 shoreTests+=count
}
assert.equal(data.islets.length,3)
console.log('3 座岛屿，'+shoreTests+' 次离岸步行均未落水')

// The two park gates admit pedestrians. Check each panel and goal net,
// then walk between the posts and verify the back net stops the walker.
for(const g of gates)both(across(g,2.2))
for(const s of bar){
 const line=across([s.slice(0,2),s.slice(2)],.58)
 assert(!walkPath(line).pass&&!walkPath(line.toReversed()).pass,'missing fence '+s)
}
for(const goal of [6,9]){
 const [[x,z,u,v],[X,Z]]=bar.slice(goal,goal+2)
 const at=t=>[(x+X)/2+t*(u-x),(z+Z)/2+t*(v-z)]
 both([at(-.8),at(.4)])
 assert(!walkPath([at(.4),at(1.2)]).pass)
}
console.log('球场两处入口步行通过，场边围网与球门后网有碰撞')
for(const [x,z] of lanes.courts){
 for(const [u,v] of [...trees,...yardTrees.map(t=>t.slice(1))]){
  assert(Math.abs(x-u)>29.5||Math.abs(z-v)>14.5,'树木侵入球场')
 }
 both([[x-26,z],[x+26,z]])
 for(const sign of [-1,1])both([[x+25*sign,z],[x+26.9*sign,z]])
 for(const seg of openGoalLines(x,z)){
  const run=across([seg.slice(0,2),seg.slice(2)],.6)
  assert(!walkPath(run).pass&&!walkPath(run.toReversed()).pass,'missing net '+seg)
 }
}
console.log('西关小学外巷、道北路北巷两块球场无树木侵入，4 处球门开口及侧网、后网通过')

// At both long footbridges and two shorter approaches, only the car sees
// a barrier across the opening. The bridge traversal above uses walk mode.
for(const [x,z,u,v] of [[156,-548,157,-511],[212,532,201,482],[67,-425,84,-425],[73.5,-425,84,-425],[-706,-191,-659,-184]]){
 const car={x,z,a:Math.atan2(v-z,u-x),speed:7,steer:0,dist:0,shake:0}
 for(let i=0;i<1000&&!car.impact;i++)step(car,walk,1/120)
 assert(car.impact==='bank'&&car.dist>0&&car.dist<Math.hypot(u-x,v-z),'car entered a pedestrian deck near '+[x,z])
}
console.log('4 处步行栈桥入口共 5 个起点均阻止车辆驶上桥面')

// Check each bench, post, platform and other garden fitting. Test central
// clearance through open structures, too, to prevent invisible solid boxes.
for(const [kind,x,z,a]of park.objects){
 const at=(t,f)=>move(x,z,a,t,f)
 const barrier=(t,f,u,v)=>assert(!walkPath([at(t,f),at(u,v)]).pass,'walked through '+[kind,x,z])
 if(kind==='pavilion'){
  both([at(0,-3),at(0,3)])
  barrier(1.88,1,1.88,2.7)
 }else if(kind==='pergola'){
  both([at(-5,0),at(5,0)])
  barrier(1.57,.63,1.57,2)
 }else if(kind==='deck'){
  both([at(0,-2.18),at(0,1.46)])
  barrier(0,1.46,0,2.65)
 }else{
  const r={bench:.94,lamp:.82,fitness:1.1,rock:1.8}[kind]
  assert(r,'unknown park object '+kind)
  barrier(0,-r,0,r)
 }
}
console.log(park.objects.length+' 处设施的通行及阻挡检查通过')
