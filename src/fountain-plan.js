import {px,petals,pool,gardenWater} from './landmark-plan.js'
import {move,cos,sin} from './geom.js'
import {inside} from './inside.js'
const TAU=Math.PI*2
export const cycle=40
const [cx,cz]=px(594,636),wings=petals.map(p=>p.ring(1.046))
export const outlets=[]
// Keep streams, spray and the landing point in open water and off the five footways.
export function openWater(x,z){
 return inside(x,z,pool)&&gardenWater(x,z,2.15,true)&&!wings.some(r=>inside(x,z,r))
}
function add(x,z,angle,reach,kind,phase){
 const dx=cos(angle)*reach,dz=sin(angle)*reach
 for(let j=0;j<=5;j++){
  const u=x+dx*j/5,v=z+dz*j/5
  for(const [a,b]of [[0,0],[-1,0],[1,0],[0,-1],[0,1]])if(!openWater(u+a,v+b))return
 }
 outlets.push({x,z,dx,dz,kind,phase})
}
for(let i=0;i<162;i++){
 const a=i*TAU/162,[x,z]=move(cx,cz,.11,104*cos(a),82*sin(a))
 add(x,z,a+.11+Math.PI,4.9,0,a)
 if(i%3===1)add(x,z,a+.11,1.42,1,a)
}
// Small circular batteries in the wider bays. Positions are inferred from the basin.
for(const [u,v]of [[445,542],[427,620],[488,717],[693,719],[752,590],[640,524],[534,752],[674,756]]){
 const [x,z]=px(u,v),phase=Math.atan2(z-cz,x-cx)
 if(!openWater(x,z))continue
 add(x,z,phase,.28,2,phase)
 for(let j=0;j<12;j++){
  const a=TAU*j/12
  add(...move(x,z,a,3.62),a+Math.PI,2.85,3,phase+.13*sin(a))
 }
}
