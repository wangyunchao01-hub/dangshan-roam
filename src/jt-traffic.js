import {jtWeight} from './jt-mode.js'
import district from './district.json' with {type:'json'}
const {abs,hypot,sin,cos,atan2,max,min,sqrt}=Math
const route=district.roads.find(r=>r.name==='宴嬉路').p
const segments=[]
let total=0
for(let i=1;i<route.length;i++){
 const [x,z]=route[i-1],[u,w]=route[i],d=hypot(u-x,w-z)
 if(!d)continue
 segments.push({a:total,x,z,ux:(u-x)/d,uz:(w-z)/d,d});total+=d
}
function along(m){
 const e=segments.find(e=>m<=e.a+e.d)||segments.at(-1)
 return [e.x+e.ux*(m-e.a),e.z+e.uz*(m-e.a)]
}
export function lanePoint(m,sign){
 const [x,z]=along(m),[x0,z0]=along(m-5),[x1,z1]=along(m+5)
 const a=atan2(sign*(z1-z0),sign*(x1-x0))
 return {x:x-2.91*sin(a),z:z+2.91*cos(a),a,dx:cos(a),dz:sin(a)}
}
const lo=835,hi=2050,span=hi-lo
// Oriented car boxes. The car motion loop uses this before committing each 9 ms substep.
export function touch(v,x,z,a,walk){
 const X=x-v.x,Z=z-v.z
 if(abs(X)>6.1||abs(Z)>6.1)return false
 const f=abs(X*v.dx+Z*v.dz),s=abs(Z*v.dx-X*v.dz)
 if(walk)return f<2.76&&s<1.31
 const u=cos(a),w=sin(a),c=abs(u*v.dx+w*v.dz),q=abs(w*v.dx-u*v.dz)
 return f<2.47+2.59*c+1.02*q&&s<1+2.59*q+1.02*c&&
   abs(X*u+Z*w)<2.59+2.47*c+q&&abs(Z*u-X*w)<1.02+2.47*q+c
}
export function trafficModel(){
 const cars=[]
 for(let sign of [1,-1])for(let i=0;i<18;i++){
  const m=lo+((sign===1?581:588)+i*span/18+11*sin(i*1.84+sign))%span
  const v=7.5+1.23*Math.cos(i*.93+sign)
  cars.push({sign,m,desired:v,speed:v,...lanePoint(m,sign)})
 }
 let active=false
 function inView(v){return active&&!v.parkedOverlap&&jtWeight(v.x,v.z)>.005}
 function blocks(x,z,a,foot=false){return active&&cars.some(v=>touch(v,x,z,a,foot)&&inView(v))}
 function advance(s,dt){
  // The ends of the simulated strip lie outside the usable field of view.
  const {x,z}=s.free?s.orbit:s,near=hypot(x-160,z+490)<385
  active=near&&!s.cruise
  if(!active)return
  const driver=s.walk?s.park:s
  for(const v of cars){
   const {dx,dz}=v
   let room=100
   for(const n of cars){
    if(n.sign!==v.sign||n===v)continue
    const gap=(n.m-v.m)*v.sign
    room=min(room,(gap<0?gap+span:gap)-6.3)
   }
   // Limit bunching after several laps. Compress the range of speeds when
   // there is a queue ahead, and gradually regain a full headway.
   const flowSpeed=7.55+.4*(v.desired-7.55)+max(-1.55,min(1.3,(room-61)*.046))
   function yieldTo(o,foot){
    const vx=o.x-v.x,vz=o.z-v.z,f=vx*dx+vz*dz
    if(f<0||f>38||v.parkedOverlap)return
    const width=foot?1.72:2.2+1.52*abs(sin(o.a-v.a))
    if(abs(vz*dx-vx*dz)<width)room=min(room,f-(foot?4.4:9.2))
   }
   yieldTo(driver,false)
   if(s.walk)yieldTo(s,true)
   const target=min(flowSpeed,sqrt(6.5*max(0,room)),max(0,room*.92))
   const rate=max(-7*dt,min(2.1*dt,target-v.speed))
   v.speed=max(0,v.speed+rate)
   const next=lo+((v.m+v.sign*min(max(0,room),dt*v.speed)-lo+span)%span)
   const pose=lanePoint(next,v.sign)
   v.braking=rate<-.025||v.speed<.6
   if(touch(pose,driver.x,driver.z,driver.a,false)||(s.walk&&touch(pose,s.x,s.z,s.a,true))){
    v.speed=0;v.braking=true
    // A teleport can place a stationary player inside a car. Withdraw it until clear.
    v.parkedOverlap=touch(v,driver.x,driver.z,driver.a,false)||(s.walk&&touch(v,s.x,s.z,s.a,true))
    if(v.parkedOverlap){Object.assign(v,pose);v.m=next;v.speed=4}
   }else{
    Object.assign(v,pose);v.m=next;v.parkedOverlap=false
   }
  }
 }
 return {cars,advance,blocks,inView}
}
