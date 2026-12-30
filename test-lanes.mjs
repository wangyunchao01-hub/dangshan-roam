// Run after regenerating district, lanes and parks with: node test-lanes.mjs
// Every straight segment is tested independently; turns at junctions are not
// implied. Test centre and right-hand tracks with the shipped vehicle physics.
import assert from 'node:assert/strict'
import {network} from './src/region.js'
import {containsRoad} from './src/routes.js'
import {step,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'

parkedCollisions(addParked({add(){}}))
const group=process.argv.includes('--ring')?'review':'estate'
const title=group==='review'?'东南内环路':'小区路'
const lanes=network.filter(r=>r.kind===group)
assert(lanes.length>0,'No residential lanes loaded')
const forward=new Set(['KeyW']),coast=new Set()
const dt=1/120,cruise=6,epsilon=.001
const {hypot,atan2,min,max,abs,ceil}=Math
const fmt=(x,z)=>'('+x.toFixed(2)+', '+z.toFixed(2)+')'
const problems=[]
let segments=0,runs=0,metres=0,travel=0
function drive(a,b,offset,label){
 const [x,z]=a,[u,v]=b,length=hypot(u-x,v-z)
 const dx=(u-x)/length,dz=(v-z)/length
 // Do not spawn via place(): at a junction it can snap to the connecting
 // arterial's own lane, offset several metres from the road under test.
 const ox=x-dz*offset,oz=z+dx*offset
 const s={x:ox,z:oz,a:atan2(v-z,u-x),speed:0,steer:0,shake:0,dist:0,walk:false}
 const report=why=>problems.push(label+' 右偏 '+offset.toFixed(2)+' m '+fmt(x,z)+' → '+fmt(u,v)+
  ' 在 '+fmt(s.x,s.z)+' 里程 '+s.dist.toFixed(2)+' m：'+why)
 const frames=ceil((length/(cruise-.1)+3)/dt)
 for(let k=0;k<frames&&s.dist<length-epsilon;k++){
  // Small final steps avoid falsely attributing obstacles beyond the end
  // of a dead-end street to the street itself. The car still has its full
  // 2.59 m forward envelope at both endpoints.
  const h=min(dt,(length-s.dist)/(s.speed+6*dt))
  step(s,s.speed<cruise?forward:coast,h)
  if(s.impact)return report('碰撞 '+s.impact)
  const along=(s.x-ox)*dx+(s.z-oz)*dz
  const lateral=abs((s.x-ox)*dz-(s.z-oz)*dx)
  if(!(along>=0&&along<=length+epsilon&&lateral<=epsilon&&containsRoad(s.x,s.z)))
   return report('位置偏离路段')
 }
 if(!(hypot(s.x-(u-dz*offset),s.z-(v+dx*offset))<=epsilon))
  return report('未到终点')
 travel+=s.dist
}

for(const [i,r] of lanes.entries()){
 assert(r.p.length>=2&&Number.isFinite(r.w)&&r.w>=2.46,'无效小区路 #'+i)
 // Reserve 1.03 m body radius plus 20 cm from the edge of the pavement.
 const right=max(0,min(.225*r.w,r.w/2-1.23))
 for(let j=1;j<r.p.length;j++){
  const p=r.p[j-1],q=r.p[j],length=hypot(q[0]-p[0],q[1]-p[1])
  assert(Number.isFinite(length)&&length>epsilon,'无效路段 #'+i+'/'+j)
  segments++
  metres+=length
  for(const offset of new Set([0,right])){
   for(const [a,b] of [[p,q],[q,p]]){
    runs++
    drive(a,b,offset,'路段['+i+'] '+r.name+' 第'+j+'段')
   }
  }
 }
}
for(const p of problems)console.error(p)
console.log(lanes.length+' 条'+title+'折线，'+segments+' 段，单程中心线 '+(metres/1000).toFixed(3)+
 ' km，双向中心及靠右行驶 '+(runs-problems.length)+'/'+runs+' 次通过，完成 '+(travel/1000).toFixed(3)+' km。')
assert.equal(problems.length,0,title+'通行测试未通过，详见上方位置')
