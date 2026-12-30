import course from './river-course.json' with {type:'json'}
import city from './data.json' with {type:'json'}
import park from './parks.json' with {type:'json'}
import {inside} from './inside.js'
import {arches} from './arches.js'
import {bins,polygons} from './city-index.js'
import {clamp,eachLine,move} from './geom.js'
const {sin,cos,atan2,abs,hypot,min,max}=Math
export const afloatMode=type=>type==='speedboat'||type==='launch'
const edges=bins(),dry=polygons()
for(const p of [[course.land],...city.islets.map(q=>[q]),...park.deck])dry.add(p,true)
for(const line of [city.river,course.land,...city.islets,...park.deck.flat()]){
 eachLine(line,(x,z,u,v,a,d)=>{
  edges.add({x,z,dx:(u-x)/d,dz:(v-z)/d,d},min(x,u)-2,min(z,v)-2,max(x,u)+2,max(z,v)+2)
 })
}
export function nearVault(x,z,pad=0){
 for(const b of arches){
  if(abs(x-b.x)>55+pad||abs(z-b.z)>55+pad)continue
  const [u,v]=b.local(x,z)
  if(abs(u)<b.half+pad&&abs(v)<b.width+pad)return b
 }
}
function clear(x,z,r){
 if(!inside(x,z,city.river)||dry.at(x,z))return false
 for(const e of edges.at(x,z)){
  const dx=x-e.x,dz=z-e.z,t=clamp(dx*e.dx+dz*e.dz,0,e.d)
  if((dx-t*e.dx)**2+(dz-t*e.dz)**2<(r+.39)**2)return false
 }
 const b=nearVault(x,z,r)
 if(!b)return true
 const [u]=b.local(x,z)
 // Allow for rider height, heave and the water datum at -1.21.
 return b.vault(abs(u)+r)>.98
}
export function boatClear(x,z,a,type){
 const r=type==='speedboat'?1.09:1.18
 for(const t of [-1.6,-.8,0,.8,1.6])if(!clear(x+t*cos(a),z+t*sin(a),r))return false
 return true
}
const points=course.course,distances=[0]
for(const [i,p]of points.entries()){
 const q=points[(i+1)%points.length]
 distances.push(distances[i]+hypot(p[0]-q[0],p[1]-q[1]))
}
export const lap=distances.at(-1)
export function onCourse(d){
 d=(d%lap+lap)%lap
 let l=0,h=points.length
 while(h>l+1){const m=(l+h)>>1;if(distances[m]>d)h=m;else l=m}
 const [x,z]=points[l],[u,v]=points[h%points.length]
 const a=atan2(v-z,u-x)
 return [...move(x,z,a,d-distances[l]),a]
}
export function moor(s,reset=false){
 let d=lap-18
 if(reset){
  let gap=Infinity
  points.forEach(([x,z],i)=>{const r=hypot(s.x-x,s.z-z);if(r<gap){d=distances[i];gap=r}})
 }
 const [x,z,a]=onCourse(d)
 Object.assign(s,{x,z,a,cam:a,mode:4,view:0,zoom:1,pitch:0,speed:0,steer:0,shake:0,walk:false,impact:null,cruise:null,brake:false})
}
export function startVoyage(s){
 moor(s)
 s.cruise={water:true,d:lap-18,progress:0}
}
export function sail(s,dt,throttle,turn,brake,boost){
 const quick=s.transport==='speedboat',auto=s.cruise?.water?s.cruise:null
 const top=quick?(boost?19:14.2):6.2
 const v=s.speed
 let speed=v
 if(auto){
  const heading=onCourse(auto.d+11)[2]-s.a
  const target=min(top,quick?max(5,14-abs(Math.sin(heading))*16):6,Math.sqrt(5*max(0,lap*(1-auto.progress))))
  speed+=clamp(target-speed,-7*dt,4.3*dt)
 }else if(brake||v*throttle<0)speed=Math.sign(v)*max(0,abs(v)-dt*(quick?7:4))
 else if(throttle)speed=clamp(v+dt*throttle*(quick?5.6:2.3),-3.4,top)
 else speed=Math.sign(v)*max(0,abs(v)-dt*(.36+.17*abs(v)))
 s.steer+=(turn-s.steer)*(1-Math.exp(-5*dt))
 let a=s.a+s.steer*(.49+min(1,abs(speed)*.16)*.48)*dt*(speed<-.2?-1:1)
 let [x,z]=move(s.x,s.z,a,speed*dt)
 if(auto){
  const travelled=min(lap-auto.progress*lap,speed*dt)
  auto.d+=travelled;auto.progress+=travelled/lap
  ;[x,z]=onCourse(auto.d)
  const [u,w]=onCourse(auto.d+1.9)
  a=atan2(w-z,u-x)
  if(auto.progress>.99998){s.cruise=null;s.completed='sailed';speed=0}
 }
 if(boatClear(x,z,a,s.transport)){
  Object.assign(s,{x,z,a,speed});s.dist+=abs(speed)*dt
 }else{
  if(boatClear(s.x,s.z,a,s.transport))s.a=a
  s.impact='waterEdge';s.speed=0;s.cruise=null
 }
}
