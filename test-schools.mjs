import assert from 'node:assert/strict'
import {schools,schoolAt} from './src/satellites.js'
import {check,blocked,step} from './src/physics.js'
import {route,nearest} from './src/routes.js'
import {inside} from './src/inside.js'
const drive=(pt,walking,d)=>{
 const [x,z,a]=pt,k=new Set(['KeyW','ShiftLeft'])
 const s={x,z,a,speed:0,shake:0,walk:walking,dist:0,steer:0,park:{x:-350,z:0}}
 for(let i=0;i<60*d&&!s.impact&&Math.hypot(s.x-x,s.z-z)<d;i++)step(s,k,1/120)
 return {...s,metres:Math.hypot(s.x-x,s.z-z)}
}
assert.equal(schools.length,13)
assert.equal(new Set(schools.map(s=>s.key)).size,schools.length)
for(const site of schools){
 const {street,plan}=site
 console.log(site.name,street.roads.length,street.buildings.length,plan.buildings.length,site.trees.length,site.blockers.length,site.spots.length)
 const [x,z]=street.drive
 assert.equal(schoolAt(x,z),site)
 assert(route(x,z,0,0).length)
 if(site.extension){
  const path=route(0,0,x,z)
  assert(path.length>1)
  for(let j=1;j<path.length;j++){
   const [m,n]=path[j-1],[u,v]=path[j],a=Math.atan2(v-n,u-m)
   for(let i=0;i<Math.hypot(u-m,v-n);i+=.45){
    const X=m+Math.cos(a)*i,Z=n+Math.sin(a)*i
    assert(!check(X,Z,a)&&!blocked(X,Z,.42),site.name+'校门导航受阻 '+[X,Z])
   }
  }
 }
 assert(route(x,z,...schools.find(s=>s!==site).street.drive).length)
 if(['gucheng','fuxiao','third'].includes(site.key)){
  for(const [i,[p]] of site.buildings.entries()){
   for(const [other]of site.buildings.slice(0,i)){
    const overlaps=(a,b)=>a.some(([x,z])=>inside(x,z,b))
    assert(!overlaps(p,other)&&!overlaps(other,p),site.name+'楼体重叠 '+i)
   }
  }
  for(const [,u,v]of site.trees){
   const road=nearest(u,v)
   assert(road.d>=road.road.w/2,site.name+'树木进入行车道 '+[u,v])
   assert(!site.buildings.some(([p])=>inside(u,v,p)),site.name+'树木穿楼 '+[u,v])
  }
 }
 if(site.inTown){
  assert(nearest(x,z).d<.2)
  assert.equal(street.roads.length,0)
  assert(!check(x,z,street.drive[2]))
 }else assert.equal(nearest(x,z).road.kind,'satellite')
 for(const r of street.roads){
  const pt=r.p[0]
  const p=route(x,z,...pt)
  assert(p.length,'no local route '+r.name+' '+pt)
 }
 for(const spot of site.spots){
  assert.equal(schoolAt(...spot.walk)?.key,site.key)
  const p=drive(spot.walk,true,2.5)
  console.log(spot.name,p.metres.toFixed(2),site.buildings.filter(([b])=>inside(...spot.walk.slice(0,2),b)).map(o=>o[2]))
  assert(!site.buildings.some(([b])=>inside(...spot.walk.slice(0,2),b)))
  assert(p.metres>=2.45,'walk spawn '+spot.name)
 }
 const gate=drive(site.spots[0].walk,true,site.key==='new'?18:23)
 assert(gate.metres>17&&inside(gate.x,gate.z,plan.boundary),'entry not passable '+JSON.stringify(gate))
 if(site.inTown){
  const car=drive(street.drive,false,3)
  assert(car.metres>2.9,site.name+'起步受阻')
  continue
 }
 const car=drive(street.drive,false,60)
 console.log('到门停车',car.metres.toFixed(2),car.impact)
 assert(car.metres>18&&car.impact&&!inside(car.x,car.z,plan.boundary),'car gate')
}
