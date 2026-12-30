import {scenes} from './landmark-plan.js'
import {route} from './routes.js'
import {S9T} from './vehicle.js'
// Drive the existing road geometry; the controller only supplies throttle and
// steering. Transitions, including all four bridge crossings, use step().
import city from './data.json' with {type:'json'}
import district from './district.json' with {type:'json'}
const {sin,cos,min,max,atan2,hypot,sqrt,abs}=Math
const origin=[-2,-36]
let loop,schoolTrack,secondTrack,squareTrack
function itinerary(){
 const inner=name=>city.roads.find(r=>r.name===name)
 const outer=name=>district.roads.find(r=>r.name===name)
 const north=outer('芒砀北路'),south=outer('芒砀南路'),lidu=outer('梨都路')
 const shore=outer('宴嬉路'),ring=outer('内环路')
 const junction=north.p.at(-1)
 const points=[]
 const dist=(p,q)=>hypot(q[0]-p[0],q[1]-p[1])
 function leg(road,from=road.p[0],to=road.p.at(-1),speed=16){
  const nearest=q=>road.p.reduce((i,p,j)=>dist(q,p)<dist(q,road.p[i])?j:i,0)
  let i=nearest(from),end=nearest(to),dir=i<end?1:-1
  // The actual intersection may be partway along an edge, e.g. 宴嬉路.
  let start=from
  for(;i!==end;i+=dir){
   let target=i+dir===end?to:road.p[i+dir]
   const [x,z]=start,dx=target[0]-x,dz=target[1]-z
   const length=hypot(dx,dz),count=Math.ceil(length)
   const offset=road.w*(road.w>=16?.125:.17)
   for(let j=0;j<count;j++){
    points.push([x+dx*j/count,z+dz*j/count,offset,speed])
   }
   start=target
  }
 }
 // Leave via 北关桥. Follow the new boundary clockwise and turn back down
 // 芒砀北路; on this second pass take the eastern half of 宴嬉路.
 const northIn=inner('芒砀北路')
 leg(northIn,origin,northIn.p.at(-1),12)
 leg(north,north.p[0],junction,12.25)
 leg(lidu,junction)
 leg(outer('东升路'))
 leg(outer('道北路'))
 leg(outer('红山路'),undefined,undefined,14)
 leg(lidu,lidu.p[0],junction)
 leg(north,junction,[-25,-688],14)
 leg(shore,[-25,-688],shore.p.at(-1),12.5)
 // Cross the old city from east to west, then return through 南关桥.
 const east=outer('人民东路'),west=outer('人民西路')
 leg(east,shore.p.at(-1),east.p[0],12.5)
 for(let r of [inner('人民东路'),inner('人民西路')])leg(r,r.p.at(-1),r.p[0],11.5)
 leg(west,west.p[0],ring.p[0],12.5)
 leg(ring,undefined,undefined,12.5)
 leg(south,ring.p.at(-1),south.p[0],12)
 const southIn=inner('芒砀南路')
 leg(southIn,southIn.p.at(-1),southIn.p[0],11.5)
 leg(northIn,northIn.p[0],origin,11.5)
 return smoothTrack(points,true)
}
// Arrive beside the pedestrian crossing on the eastbound carriageway.
// The stone and gate are across the median. Do not drive through it.
export const schoolArrival=[3819,-1333]
export const schoolStart=[-63,-1]
export function schoolPath(second=false){
 if(second==='square')return route(...schoolStart,...scenes[0][2])
 if(!second)return route(...schoolStart,...schoolArrival)
 const inbound=route(...schoolStart,-1193,96),outbound=route(-1193,96,-1218,-1261)
 const turn=Array.from({length:17},(_,i)=>[-1191-4.4*sin(i*Math.PI/16),96-4.4*cos(i*Math.PI/16)])
 return [...inbound.slice(0,-2),...turn,...outbound.slice(2)]
}
function approach(second=false){
 const points=[],p=schoolPath(second)
 for(let i=1;i<p.length;i++){
  const [x,z]=p[i-1],[u,v]=p[i],n=Math.ceil(Math.hypot(u-x,v-z))
  const turn=x>3660&&z< -1350,pace=second===true&&z>72?4.65:turn?8.5:x>1850&&x<3580?22:x>1160&&x<1650?10:14
  for(let j=0;j<n;j++){
   const m=x+(u-x)*j/n,q=z+(v-z)*j/n
   const t=second==='square'&&q< -1600?min(1,max(0,(m-1250)/124)):0
   points.push([m,q,turn?0:2.67+13.47*t*t*(3-2*t),t>.95?5.7:pace])
  }
 }
 return smoothTrack(points,false)
}
function smoothTrack(points,closed){
 const dist=(p,q)=>hypot(q[0]-p[0],q[1]-p[1])
 const n=points.length,at=closed?i=>(i+n)%n:i=>min(n-1,max(0,i))
 const heading=(p,i,w)=>atan2(p[at(i+w)][1]-p[at(i-w)][1],p[at(i+w)][0]-p[at(i-w)][0])
 const lane=points.map(([x,z,r],i)=>{
  const a=heading(points,i,8)
  return [x-sin(a)*r,z+cos(a)*r]
 })
 // Round every junction without cutting across the opposite sidewalk.
 const path=lane.map((_,i)=>{
  let x=0,z=0
  for(let j=-8;j<=8;j++){
   const [u,v]=lane[at(i+j)],w=9-abs(j)
   x+=w*u;z+=w*v
  }
  return [x/81,z/81]
 })
 const speed=new Float32Array(n),length=new Float32Array(n+1)
 for(let i=0;i<n;i++){
  const da=heading(path,i+3,3)-heading(path,i-3,3)
  const bend=abs(atan2(sin(da),cos(da)))
  speed[i]=min(points[i][3],sqrt(18/max(.001,bend)))
  length[i+1]=length[i]+dist(path[i],path[at(i+1)])
 }
 // Keep braking comfortably below the 5.2 m/s² available in the simulator.
 let v=.6
 for(let i=n-1;i>=0;i--){
  v=speed[i]=min(speed[i],sqrt(v*v+6*(length[i+1]-length[i])))
 }
 return {path,speed,length,n,start:heading(path,0,4)}
}
export function startCityCruise(s,jump){
 const track=loop??=itinerary()
 jump(...origin,track.start)
 s.completed=null;s.impact=null
 s.cruise={city:true,index:0,progress:0,elapsed:0}
}
export function startSchoolCruise(s,jump,second=false){
 const track=second==='square'?(squareTrack??=approach('square')):second?(secondTrack??=approach(true)):(schoolTrack??=approach())
 jump(...schoolStart,track.start)
 s.completed=null;s.impact=null
 s.cruise={city:true,school:true,second,index:0,progress:0,elapsed:0}
}
export function driveCityCruise(s,dt){
 const f=s.cruise
 if(!f?.city)return null
 const {path,n,speed,length}=f.second==='square'?squareTrack:f.second?secondTrack:f.school?(schoolTrack??=approach()):(loop??=itinerary())
 const at=f.school?i=>min(i,n-1):i=>i%n
 const distance=i=>hypot(path[at(i)][0]-s.x,path[at(i)][1]-s.z)
 let k=f.index
 while(k<n&&k<f.index+12&&distance(k+1)<distance(k))k++
 f.index=k;f.progress=length[k]/length[n];f.elapsed+=dt
 const arrived=f.school?k>=n-2&&distance(n-1)<1.15:k===n
 if(arrived||s.impact||distance(k)>9||f.elapsed>1800){
  s.cruise=null;s.steer=0;s.speed=0
  s.completed=arrived&&!s.impact?(f.second==='square'?'squareDone':f.second?'secondDone':f.school?'schoolDone':'cityDone'):'halt'
  return null
 }
 const [x,z]=path[at(k+Math.round(3.8+s.speed*.47))]
 const a=atan2(z-s.z,x-s.x)-s.a
 return {target:speed[k],angle:Math.atan(2*S9T.wheelbase*sin(a)/max(2.4,hypot(x-s.x,z-s.z)))}
}
