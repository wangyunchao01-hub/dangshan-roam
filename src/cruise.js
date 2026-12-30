import {S9T} from './vehicle.js'
import {driveCityCruise} from './citydrive.js'
import data from './data.json' with {type:'json'}
const {hypot,cos,sin,atan2,abs,max,min,PI}=Math
// Traverse the eight waterfront roads in order, following the right lane.
let points=[],angles=[]
for(let i of [11,10,9,8,7,6,5,4]){
 let p=data.roads[i].p.slice()
 if(i!==4)p.reverse()
 for(let j=1;j<p.length;j++){
  let [x,z]=p[j-1],[u,v]=p[j],n=Math.ceil(hypot(u-x,v-z))
  for(let t=0;t<n;t++)points.push([x+(u-x)*t/n,z+(v-z)*t/n])
 }
}
const N=points.length
points=points.slice(178).concat(points.slice(0,178))
const raw=i=>points[(i+N)%N]
const diff=(a,b)=>atan2(sin(a-b),cos(a-b))
const tangent=(i,w)=>atan2(raw(i+w)[1]-raw(i-w)[1],raw(i+w)[0]-raw(i-w)[0])
let path=points.map(([x,z],i)=>{
 let a=tangent(i,6)
 angles.push(a)
 return [x-1.58*sin(a),z+1.58*cos(a)]
})
export function startCruise(s,jump){
 jump(...points[0],angles[0])
 s.cruise={index:0,progress:0,elapsed:0}
}
export function driveCruise(s,dt){
 if(s.cruise?.city)return driveCityCruise(s,dt)
 const f=s.cruise
 if(!f)return null
 let k=f.index
 const dist=j=>hypot(s.x-path[j%N][0],s.z-path[j%N][1])
 while(k<f.index+14&&dist(k+1)<dist(k))k++
 f.index=k;f.progress=min(1,k/N);f.elapsed+=dt
 if(k>=N||dist(k)>10||s.impact||f.elapsed>400){
  s.cruise=null;s.speed=0;s.steer=0;s.completed=k>=N?'done':'halt';return null
 }
 let v=min(12.25,Math.sqrt(max(0,5.8*(N-k)))+.75)
 for(let j=0;j<44;j+=2){
  let turn=abs(diff(angles[(k+j+7)%N],angles[(k+j)%N]))
  if(turn>.08)v=min(v,Math.sqrt((turn>.26?4.15:7.4)**2+6*max(0,j-4)))
 }
 let aim=k+Math.floor(min(11,4.2+abs(s.speed)*.53))
 let [tx,tz]=path[aim%N],error=diff(atan2(tz-s.z,tx-s.x),s.a)
 return {angle:Math.atan(2*S9T.wheelbase*sin(error)/max(2.5,hypot(tx-s.x,tz-s.z))),target:v}
}
