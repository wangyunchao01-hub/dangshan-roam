import {entranceApproach,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'
import {route,containsRoad} from './src/routes.js'
import {cityNetwork as network} from './src/region.js'
import survey from './src/survey.json' with {type:'json'}
import courts from './src/compounds.json' with {type:'json'}
import assert from 'node:assert/strict'
parkedCollisions(addParked({add(){}}))
const missed=courts.gates.filter(g=>!entranceApproach(g)).map(g=>g[5])
const isolated=network.filter(r=>!route(...r.p[0],...network[0].p[0]).length)
console.log('Gates',courts.gates.length,'unavailable',missed,'roads',network.length,'isolated',isolated.length,isolated.slice(0,3))
assert.equal(missed.length+isolated.length,0)
assert.equal(survey.after[1],0)
assert.equal(Object.keys(survey.vol).length,21)
for(const id in survey.vol)assert(survey.gap[id]>=1.3,id)
import city from './src/data.json' with {type:'json'}

const [a,b,c,d]=city.bld.find(o=>o[4]===559)[1]
const axis=(b[0]+b[1]+c[0]+c[1])/2
const delta=([x,z],[u,v])=>Math.hypot(x-u,z-v)
const reflect=([x,z])=>[axis-z,axis-x]
assert(delta(reflect(a),d)<1e-6&&delta(reflect(b),c)<1e-6)
assert(Math.abs(delta(a,b)-6.4)<.001)
assert(Math.abs(Math.atan2(c[1]-b[1],c[0]-b[0])-Math.PI/4)<1e-9)
assert(Math.min(...Object.values(survey.gap))>=1)
for(const f of Object.values(survey.features))assert(f.gap>0)
console.log('中国黄金正东北 45°，双翼等长',delta(a,b).toFixed(3),delta(c,d).toFixed(3),'m')

// Every map jump has to land on a road, including review points on a waterway.
import {place,toggleWalk} from './src/physics.js'
import {nearest} from './src/routes.js'
const {zones,missing,details}=survey.streets
assert.equal(zones.reduce((sum,r)=>sum+r.prior,0),missing.length)
assert.equal(details.length,survey.excluded.length)
assert.deepEqual(zones.flatMap(r=>r.todo).sort((a,b)=>a-b),details.map((_,i)=>i))
function trial(x,z,tag){
 const r=nearest(x,z),s={}
 place(s,r.x,r.z,r.a)
 assert(Number.isFinite(s.x)&&Number.isFinite(s.z)&&containsRoad(s.x,s.z,.05),tag)
 toggleWalk(s)
 assert(s.walk&&Math.hypot(s.park.x-s.x,s.park.z-s.z)>1,tag)
}
for(const {name,bounds:[x,z,u,v],todo} of zones){
 trial((x+u)/2,(z+v)/2,name)
 for(const i of todo){
  const [zone,,line]=survey.excluded[i]
  assert.equal(zone,name)
  const X=line.map(p=>p[0]),Z=line.map(p=>p[1])
  trial((Math.min(...X)+Math.max(...X))/2,(Math.min(...Z)+Math.max(...Z))/2,name+' #'+(i+1))
 }
}
console.log('校准图中心试车与下车步行通过',zones.length,'个片区',details.length,'个待核位置')
for(const [id,[count,median,flag]] of Object.entries(survey.streets.heights)){
 assert(survey.gap[id]>=1&&Number.isInteger(count)&&count>=0,id)
 assert(count?Number.isFinite(median):median===null,id)
 assert.equal(count<3,flag==='样本不足',id)
}

// The old 内环西巷 tie-in stops inside the existing roadway. Do not
// create a disconnected 4.9 m street, nor claim that it reaches the bank.
const stub=survey.excluded.find(([name])=>name==='内环西巷')
if(stub){
 const [a,b]=stub[2]
 for(let i=0;i<=20;i++){
  const x=a[0]+(b[0]-a[0])*i/20,z=a[1]+(b[1]-a[1])*i/20
  assert(containsRoad(x,z)&&nearest(x,z).road.name==='内环路')
 }
 console.log('内环西巷短段 21 个采样点都落在内环路，未重复铺路')
}
const review=survey.streets
assert.equal(review.zones.reduce((total,r)=>total+r.last,0),review.prior.length)
for(const [id,row] of Object.entries(review.priority)){
 const c=review.changes[id]
 if(c.restored)assert(row.now>=98&&row.now>row.prev,id)
 else assert(c.shift>=10,id)
}
assert.equal(Object.values(review.changes).filter(v=>v.restored).length,18)
assert.deepEqual(Object.keys(review.changes).filter(k=>review.changes[k].phase7).sort(),
 ['D108','D127','D134','D169','D353','D370','D409','D504','D818'])
assert.equal(review.prior.length,34)
assert.equal(survey.excluded.length,30)
assert.equal(Object.values(review.changes).filter(v=>v.latest).length,0)
for(const name of ['嘉泰广场','西关河东巷'])assert.equal(zones.find(z=>z.name===name).todo.length,0)
for(const name of ['喜丽雅','西关小学外巷'])assert(zones.find(z=>z.name===name).todo.length>0)
assert.equal(review.zones.find(z=>z.name==='春天里').todo.length,0)
assert.equal(review.phase7Axes.length,15)
assert.equal(review.oldAxes.length,4)
assert.deepEqual(review.edits.map(e=>e.id),[38,40,41,53])
for(const [name,before,after] of [['汽车站家属院',1,0],['二车队家属院',2,1],['道北路北巷',5,3]]){
 const zone=zones.find(r=>r.name===name)
 assert.deepEqual([zone.last,zone.todo.length],[before,after],name)
}
// Detect counting a shared section twice even when both copies are drivable.
const occupied=new Set()
for(const r of network.filter(r=>r.kind==='estate')){
 for(let i=1;i<r.p.length;i++){
  const segment=[r.p[i-1].join(','),r.p[i].join(',')].sort().join('|')
  assert(!occupied.has(segment),r.name+' 重复路段 '+segment)
  occupied.add(segment)
 }
}

