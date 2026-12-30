import {landscapes,gardenWater,nearCurb,curb,stopPoint,flower} from './landmark-plan.js'
import {afloatMode,sail} from './navigation-water.js'
import {fences,guardrails} from './school-links.js'
import {swSignal} from './furniture.js'

import {schools} from './satellites.js'
import compounds from './compounds.json' with {type:'json'}
import {gatePosts,westPosts} from './paifang.js'
import {S9T} from './vehicle.js'
import {furniture,roadBoards,cornerLight,trees,lights,yardTrees} from './environment.js'
import park from './parks.json' with {type:'json'}
import {fence,openGoalLines} from './pitch.js'
import lanes from './lanes.json' with {type:'json'}
import d from './data.json' with {type:'json'}
import {driveCruise} from './cruise.js'
import {eachLine,move,cos,sin,abs,max,min,floor,hypot,clamp,atan2,PI} from './geom.js'
import {nearest,containsRoad} from './routes.js'
import outer from './district.json' with {type:'json'}
import {outerHeight,inside} from './region.js'
const coll=new Map()
const CAR=1, WALK=2
function add(x,z,u,v,r,h,kind,mask=CAR|WALK){
 let w=u-x,q=v-z
 let g={x,z,w,q,l:w*w+q*q||1,r,h,kind,mask}
 for(let a=floor((min(x,u)-r-2)/12);a<=floor((max(x,u)+r+2)/12);a++)for(let b=floor((min(z,v)-r-2)/12);b<=floor((max(z,v)+r+2)/12);b++){
  const key=a*4096+b
  if(!coll.has(key))coll.set(key,[])
  coll.get(key).push(g)
 }
}
for(const [x,z,r,h] of [...gatePosts(...outer.gate),...westPosts(...outer.gateWest)])add(x,z,x,z,r,h,'pole')
for(const [x,z,u,v,k]of compounds.walls)add(x,z,u,v,.21,[2.05,1.9,2.12,2.22][k],'wall')
for(const [index,[x,z,a,w,k,label,side]]of compounds.gates.entries()){
 if(!compounds.built?.[index])continue
 const at=(t,f)=>move(x,z,a,t,f)
 for(const sign of [-1,1]){
  let f=sign*(w/2+.37)
  add(...at(-.1,f),...at(.1,f),.36,3.66,'pole')
  if(sign===(side||1))add(...at(-.71,f),...at(-.4,f),.208,1.35,'pole')
 }
 if(side){
  let f=side*(w/2+2.5)
  // Rounded corners covering the guardhouse, including the plinth.
  for(let d of [-.87,-.29,.29,.87])add(...at(.62,f+d),...at(2.98,f+d),.39,2.94,'wall')
 }
}
function boundary(p,h,k,r=.15){eachLine(p,(x,z,u,v)=>add(x,z,u,v,r,h,k))}
// Cars retain the four vehicular bridge openings only. Pedestrians use the
// visible shoreline, which also opens at the ends of the timber boardwalks.
function rails(lines,r,mask){
 for(const p of lines)eachLine(p,(x,z,u,v)=>add(x,z,u,v,r,1.3,'bank',mask),false)
}
rails([...outer.banks,...outer.far],.235,CAR)
rails([...park.banks,...park.far],.235,WALK)
rails(outer.canal,.235,CAR|WALK)
rails(park.rails,.092,WALK)
// The islet shorelines have no continuous fence. Test the actual water
// behind all shorelines too, so short gaps between rails never lead onto it.
// Road bridges include the 2.8 m sidewalk; the deck may have interior holes.
const decks=park.deck.map(([outline,...holes])=>{
 const X=outline.map(p=>p[0]),Z=outline.map(p=>p[1])
 return {outline,holes,x0:min(...X),x1:max(...X),z0:min(...Z),z1:max(...Z)}
})
function afloat(x,z){
 if(!outer.creek.some(p=>inside(x,z,p))&&
    (!inside(x,z,d.river)||inside(x,z,d.land)||d.islets.some(p=>inside(x,z,p))))return false
 for(const p of decks){
  if(x<p.x0||x>p.x1||z<p.z0||z>p.z1)continue
  if(inside(x,z,p.outline)&&!p.holes.some(h=>inside(x,z,h)))return false
 }
 return !containsRoad(x,z,2.8)
}
for(const [i,segment] of fence(outer.field).entries())add(...segment,.074,i<6?4.7:2.1,'pole')
for(const pt of lanes.courts)for(const segment of openGoalLines(...pt))add(...segment,.074,2.1,'pole')
for(const [,x,z] of yardTrees)add(x,z,x,z,.205,4,'pole')
for(const [kind,x,z,a] of park.objects){
 const at=(t,f)=>move(x,z,a,t,f)
 const bar=(t,f,u,v,r,h)=>add(...at(t,f),...at(u,v),r,h,'pole')
 // Keep passage through open structures, including the landward platform edge.
 if(kind==='pavilion'||kind==='pergola'){
  const gazebo=kind==='pavilion',side=gazebo?1.88:1.35
  for(const t of gazebo?[-1.88,1.88]:[-4.7,-1.57,1.57,4.7]){
   for(const f of [-side,side])bar(t,f,t,f,gazebo?.23:.16,3.28)
  }
 }else if(kind==='deck'){
  for(const t of [-4.68,4.68])bar(t,-2.08,t,2.08,.09,1.36)
  bar(-4.68,2.08,4.68,2.08,.09,1.36)
 }else if(kind==='bench')bar(-.78,0,.78,0,.352,.89)
 else if(kind==='lamp')bar(0,0,0,0,.185,3.68)
 else if(kind==='rock')bar(-.72,0,.72,0,1.19,1.88)
 else if(kind==='fitness')bar(-1.03,-.1,1.03,-.1,.54,1.32)
}
for(const s of [-1,1])add(410.5,235+s*14.99,410.5,235+s*15.69,.47,3.25,"pole")

for(const {plan,buildings,trees,blockers,inTown} of schools){
 if(!inTown)eachLine(plan.boundary,(x,z,u,v)=>add(x,z,u,v,.16,.65,'campus',CAR))
 if(!inTown)for(const [p,h] of buildings)boundary(p,h,'wall',.15)
 for(const [,x,z] of trees)add(x,z,x,z,.18,4,'pole')
 for(const b of blockers)add(...b)
}
import {wen} from './market-plan.js'
for(const b of wen.blockers)add(...b)
for(const {buildings,trees,blockers} of landscapes){
 for(const [p,h] of buildings)boundary(p,h,'wall',.25)
 for(const [,x,z] of trees)add(x,z,x,z,.19,4,'pole')
 for(const b of blockers)add(...b)
}
boundary(d.pond,1.3,'bank',.24)
for(const line of [...Object.values(fences).flat(),...guardrails]){
 eachLine(line,(x,z,u,v)=>add(x,z,u,v,.21,1.25,'limit'),false)
}
for(const [p,h,style]of outer.bld)boundary(p,outerHeight(h,style),'wall',.19)
for(const [x,z] of trees)add(x,z,x,z,.2,4,'pole')
for(const [x,z] of outer.lanterns)add(x,z,x,z,.24,4.2,'pole')
for(const [x,z] of lights)add(x,z,x,z,.15,8,'pole')
boundary(d.mall,25.5,'wall',.8)
for(let [k,p,h,c,id,style,info] of d.bld){
 if(style==='gold')boundary(info,24.1,'wall',.16)
 const wallHeight=style==='gold'?9.2:style==='juran'?27.55:style==='hanting'?9.1:h*3.08+1.1
 if(style==='school'&&id===407){
  // Open the north passage to pedestrians, retaining the vehicle stop.
  const [x,z,w,d,a]=info,at=(u,v)=>move(x,z,a,u,v)
  for(const [l,r] of [[-w/2,4.36],[11.74,w/2]])
   boundary([at(l,-d/2),at(r,-d/2),at(r,d/2),at(l,d/2)],wallHeight,'wall',.23)
  add(...at(4.36,-d/2),...at(11.74,-d/2),.17,1,'campus',CAR)
  add(...at(4.36,-d/2),...at(6.49,-d/2),.2,1.7,'wall')
 }else boundary(p,wallHeight,'wall',style==='juran'?.85:.23)
}
// Four freestanding columns under the southwest canopy at 居然之家.
for(let t of [-10,-6,6,10]){
 const a=atan2(20,24),x=27+t*cos(a)-2.97*sin(a),z=-33+t*sin(a)+2.97*cos(a)
 add(x,z,x,z,.25,4.2,'pole')
}
for(let [x,z,w,b,h] of d.towers)boundary([[x-w/2,z-b/2],[x+w/2,z-b/2],[x+w/2,z+b/2],[x-w/2,z+b/2]],h,'wall')
for(let [kind,x,z] of furniture)add(x,z,x,z,kind==='light'?.16:.21,kind==='light'?7:4,'pole')
for(let a of [0,PI/2,PI,PI*1.5]){
 let x=-12.1*cos(a)-12.6*sin(a),z=-12.1*sin(a)+12.6*cos(a)
 if(a===0)[x,z]=swSignal
 add(x,z,x,z,.15,6,'pole')
}
for(let z of [-274.15,-246.85,-245.65,-218.35])add(-338.5,z,-338.5,z,.08,3.2,'pole')
export function parkedCollisions(cars){
 for(let [x,z,a,l,w] of cars){
  let dx=cos(a)*(l-w)/2,dz=sin(a)*(l-w)/2
  add(x-dx,z-dz,x+dx,z+dz,w/2,1.75,'parked')
 }
}
add(...cornerLight,...cornerLight,1.18,7.8,'pole')
for(let [x,z] of roadBoards)add(x,z,x,z,.08,3.65,'pole')
for(const [t,off,w,r,h] of [[15,23,.68,1.48,16.3],[-17,10,2.6,1,.96],[17,10,2.6,1,.96]]){
 const a=Math.atan2(-38,42),x=49+t*cos(a)+off*sin(a),z=47+t*sin(a)-off*cos(a)
 add(x-w*cos(a),z-w*sin(a),x+w*cos(a),z+w*sin(a),r,h,'pole')
}
for(let k of [-14,-9,9,14]){
 let a=Math.atan2(-38,42),x=49+k*cos(a)+6.8*sin(a),z=47+k*sin(a)-6.8*cos(a)
 add(x,z,x,z,.26,1,'pole')
}
function hit(x,z,r,y=0,cam=false,mask=CAR){
 if(!cam&&gardenWater(x,z,r,mask===WALK))return 'bank'
 let obs=coll.get(floor(x/12)*4096+floor(z/12))
 if(!obs)return null
 for(let g of obs){
  if(!(g.mask&mask)||y>g.h+.2||(cam&&g.kind!=='wall'))continue
  let a=x-g.x,b=z-g.z,t=clamp((a*g.w+b*g.q)/g.l)
  let u=a-g.w*t,v=b-g.q*t,D=u*u+v*v
  if(D<(g.r+r)*(g.r+r))return g.kind
 }
 return null
}
export function cast(x,z,h,cam){
 let w=cam.x-x,q=cam.z-z,s=cam.y-h,L=hypot(w,q,s)
 for(let l=1;l<L;l+=.31){
  let t=l/L
  if(hit(x+w*t,z+q*t,.29,h+s*t,true)){
   let a=max(.065,(l-.39)/L)
   cam.set(x+w*a,h+s*a,z+q*a)
   return true
  }
 }
 return false
}
export function check(x,z,a){
 const extent=(S9T.length-S9T.width)/2
 let X=cos(a)*extent,Z=sin(a)*extent
 return hit(x+X,z+Z,1.01)||hit(x-X,z-Z,1.01)||hit(x,z,1.03)||hit(x+X*.5,z+Z*.5,1.02)||hit(x-X*.5,z-Z*.5,1.02)
}
// Search only on the approach side. Keep a whole car length off the
// opening, including when the road narrows or ends at a bespoke gate.
export function entranceApproach([x,z,a]){
 for(const back of [6,5,4,7,8,9,10,12,14,16]){
  const [u,v]=move(x,z,a,-back)
  if(containsRoad(u,v,.05)&&!check(u,v,a))return [u,v,a]
  const p=nearest(u,v)
  if(p.d<3.5&&!check(p.x,p.z,a))return [p.x,p.z,a]
 }
 return null
}
export function place(s,x,z,angle){
 let p=nearest(x,z),a=angle??p.a,j=p.road.w*(p.road.w>=16?.125:.225)
 s.walk=false
 const atSquare=hypot(x-stopPoint[0],z-stopPoint[1])<.1
 for(let v of atSquare?[hypot(x-curb[0],z-curb[1]),j,0]:[j,0,-j]){
  let X=p.x-sin(a)*v,Z=p.z+cos(a)*v
  if(!check(X,Z,a)){s.x=X;s.z=Z;break}
 }
 Object.assign(s,{a,speed:0,steer:0,view:0,pitch:0,cam:a,shake:0,brake:false})
}
export function blocked(x,z,r=.34){
 return !!hit(x,z,r,0,false,WALK)||afloat(x,z)
}
export function toggleWalk(s){
 if(!s.walk){
  s.park={x:s.x,z:s.z,a:s.a}
  const plaza=nearCurb(s.x,s.z)
  const right=plaza&&cos(s.a)>0
  for(let side of right?[1.72,2.5,-1.72,-2.5]:[-1.72,1.72,-2.5,2.5]){
   let x=s.x-sin(s.a)*side,z=s.z+cos(s.a)*side
   if(s.trafficBlocked?.(x,z,s.a,true)||blocked(x,z,.43)||blocked((s.x+x)/2,(s.z+z)/2,.57)||blocked(s.x*.25+x*.75,s.z*.25+z*.75,.46))continue
   s.x=x;s.z=z;break
  }
  s.a=plaza?Math.atan2(flower[1]-s.z,flower[0]-s.x):s.a+s.view;s.walk=true
 }else{Object.assign(s,s.park);s.walk=false}
 s.view=0;s.pitch=0;s.cam=s.a;s.speed=s.steer=0
}
export function step(s,k,dt){
 const key=(...a)=>a.some(x=>k.has(x))?1:0
 let go=key('KeyW','ArrowUp'),back=key('KeyS','ArrowDown'),turn=key('KeyD','ArrowRight')-key('KeyA','ArrowLeft'),boost=key('ShiftLeft','ShiftRight')
 s.brake=key('Space')||go&&s.speed<-.4||back&&s.speed>.4
 s.shake*=Math.exp(-10*dt)
 if(s.walk){
  let side=key('KeyD')-key('KeyA')
  s.a+=(key('ArrowRight','KeyE')-key('ArrowLeft','KeyQ'))*dt*1.8
  if(!(go-back||side)||dt<=0){s.speed=0;return}
  let x0=s.x,z0=s.z,u=go-back,d=(boost?5.9:2.65)*dt/max(1,hypot(u,side))
  let x=s.x+(cos(s.a)*u-sin(s.a)*side)*d,z=s.z+(sin(s.a)*u+cos(s.a)*side)*d
  let ok=(x,z)=>!blocked(x,z)&&!s.pedestrianBlocked?.(x,z)&&!s.trafficBlocked?.(x,z,s.a,true)&&hypot(x-s.park.x,z-s.park.z)>1.52
  if(ok(x,s.z))s.x=x
  if(ok(s.x,z))s.z=z
  s.speed=hypot(s.x-x0,s.z-z0)/dt
  return
 }
 if(afloatMode(s.transport)){sail(s,dt,go-back,turn,key('Space'),boost);return}
 const cycle=s.transport==='bike',two=cycle||s.transport==='moto'
 const cruise=driveCruise(s,dt)
 const obstacleAt=two?(x,z,a)=>{
  const w=cycle?.35:.45,k=cycle?.55:.69
  return hit(x,z,w)||hit(x+k*cos(a),z+k*sin(a),w)||hit(x-k*cos(a),z-k*sin(a),w)
 }:check
 let v=s.speed,off=!containsRoad(s.x,s.z,.16)
 let accel=(go-back)
 let maxV=cycle?(off?3.2:boost?9.6:6.25):off?7.6:boost?29:21
 if(cruise){
  let change=clamp(cruise.target-v,-5.2*dt,3.4*dt)
  v+=change;s.brake=change<-.008
 }
 else if(key('Space'))v=Math.sign(v)*max(0,abs(v)-dt*(cycle?5.3:14))
 else if(accel&&accel*v<0)v=Math.sign(v)*max(0,abs(v)-dt*10.7)
 else if(accel)v+=accel*(accel>0?(cycle?2.15:two?8.15:boost?7.2:5.9):cycle?1.35:3.8)*dt
 else v=Math.sign(v)*max(0,abs(v)-dt*((cycle?.46:1.72)+abs(v)*.072))
 if(v>maxV)v=max(maxV,v-dt*9)
 v=clamp(v,cycle?-1.75:two?-3:-6.2,30)
 let target=cruise?clamp(cruise.angle,-.66,.66):turn*clamp(.67/(1+(v*v)*.017),.083,.67)
 s.steer+=(target-s.steer)*(1-Math.exp(-dt*(turn?9.2:12)))
 let delta=Math.tan(s.steer)*v/(two?(cycle?1.115:1.437)*(1+Math.min(1.2,v*v*.013)):S9T.wheelbase)*dt
 let a=s.a+delta,x=s.x+cos(a)*v*dt,z=s.z+sin(a)*v*dt
 let obstacle=obstacleAt(x,z,a)||(!cruise&&s.trafficBlocked?.(x,z,a)&&"traffic")
 if(!obstacle){s.x=x;s.z=z;s.a=a;s.dist+=abs(v)*dt}
 else if(!obstacleAt(x,z,s.a)&&(cruise||!s.trafficBlocked?.(x,z,s.a))){s.x=x;s.z=z}
 else{
  if(abs(v)>2)s.shake=min(.2,abs(v)*.014)
  s.impact=obstacle;v=-v*.12
 }
 s.speed=v
}
