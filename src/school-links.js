// Continuous connections to campuses and landmarks. Endpoints come from the existing street
// centre lines. Only the gaps are interpolated, not surveyed road alignments.
import {square,station} from './landmark-plan.js'
import {urban} from './urban.js'
import {additional} from './additional.js'
import {secondSchools} from './second.js'
import district from './district.json' with {type:'json'}
import {oldStreet} from './oldStreet.js'
import {newStreet} from './newStreet.js'
import {eachLine,move,atan2,cos,sin,hypot,box,patch,quad} from './geom.js'

const east=district.roads.find(r=>r.name==='人民东路').p.at(-1)
const old=oldStreet.roads[0].p
const south=newStreet.roads.find(r=>r.name==='陇海路').p
function curve(a,b,c,d,n){
 return Array.from({length:n+1},(_,i)=>{
  const t=i/n,r=1-t
  return a.map((v,j)=>r*r*r*v+3*r*r*t*b[j]+3*r*t*t*c[j]+t*t*t*d[j])
 })
}
import {jin} from './market-plan.js'
export const schoolLinks=[
 {kind:'link',name:'人民东路',w:21.6,p:curve(east,[973,137.3],[1020,162.5],old[0],7)},
 {kind:'link',name:'新砀中连接路',w:21.6,p:curve(old.at(-1),[2520,344.5],[3600,-320],south.at(-1),84)},
 {kind:'link',name:'红山路北延',w:21.6,p:[[-1218,-886],[-1218,-1040]]},
 {kind:'link',name:'西关校门连接路',w:21.6,p:[[-1149-14*115/190,96],[-1190,96]]},
 {kind:'link',name:'东升路北延',w:21.6,p:[[1096,-831],[1115,-1030]]},
 {kind:'link',name:'南站连接路',w:21.6,p:curve([-867,830],[-898,1578],[-3420,3315],[-4025,4010],137)},
 {kind:'link',name:'一小连接路',w:21.6,p:[square.street.roads[1].p.at(-1),[1824,-1122]]},
 {kind:'link',name:'四中连接路',w:21.6,p:[square.street.roads[2].p.at(-1),[1970,-1607]]},
 {kind:'link',name:'古城小学连接路',w:21.6,p:[[-1218,-1400],[-816,-1400]]},
 {kind:'link',name:'附小连接路',w:21.6,p:[[-540,802+259*28/586],[-540,1350]]},
 {kind:'link',name:'金悦城西接道',w:21.6,p:[additional[0].roads[0].p.at(-1),jin.street.roads[0].p[0]]},
 {kind:'link',name:'三小连接路',w:21.6,p:[square.street.roads[0].p.at(-1),urban.find(s=>s.key==='third').roads[0].p[0]]},
 {kind:'link',name:'宴嬉路',w:22,p:[additional[1].roads[1].p[0],jin.street.roads[1].p[0]]}
]
const angle=(p,q)=>atan2(q[1]-p[1],q[0]-p[0])
// The junctions share their cut points with the guardrails and colliders.
const ends=schoolLinks.flatMap(({p})=>[
 {pt:p[0],a:angle(p[0],p[1])},{pt:p.at(-1),a:angle(p.at(-2),p.at(-1))}
])
const margin=14.6
function cut(ring,ids,width,record=false){
 const holes=ids.map(id=>{
  const end=ends[id],{pt:[x,z],a}=end,edge=[]
  for(const side of [-1,1]){
   let best=40,hit
   eachLine(ring,(u,v,r,s,_,d,i)=>{
    const dx=r-u,dz=s-v,k=dz*cos(a)-dx*sin(a)
    if(Math.abs(k)<1e-6)return
    const t=(side*width-(v-z)*cos(a)+(u-x)*sin(a))/k
    if(t<0||t>1)return
    const point=[u+t*dx,v+t*dz],distance=hypot(point[0]-x,point[1]-z)
    if(distance<best){best=distance;hit={point,idx:i+t}}
   })
   if(!hit)throw Error('缺少道路接头 '+id)
   edge.push(hit)
  }
  if(record)end.corners=edge.map(h=>h.point)
  return edge.sort((a,b)=>a.idx-b.idx)
 }).sort((a,b)=>a[0].idx-b[0].idx)
 return holes.map(([,start],i)=>{
  const stop=holes[(i+1)%holes.length][0],out=[start.point]
  for(let j=Math.ceil(start.idx);j<stop.idx+(i===holes.length-1?ring.length:0);j++)out.push(ring[j%ring.length])
  out.push(stop.point)
  return out
 })
}
export const fences={
 first:cut(additional[0].bounds,[13,20],margin,true),
 fourth:cut(additional[1].bounds,[15,24],margin,true),
 fifth:[],
 gucheng:cut(urban.find(s=>s.key==='gucheng').bounds,[17],margin,true),
 fuxiao:cut(urban.find(s=>s.key==='fuxiao').bounds,[19],margin,true),
 third:cut(urban.find(s=>s.key==='third').bounds,[23],margin,true),
 jinyue:cut(jin.bounds,[21,25],margin,true),
 flower:cut(square.bounds,[9,12,14,22],margin,true),
 southRail:cut(station.bounds,[11],margin,true),
 secondNew:cut(secondSchools[0].street.bounds,[5,16],margin,true),
 secondOld:cut(secondSchools[1].street.bounds,[7],margin,true),
 city:cut(district.limit,[0,4,6,8,10,18],margin,true),
 old:cut([oldStreet.bounds[0],[1419,-345],[1419,-445],[1571,-445],[1571,-345],...oldStreet.bounds.slice(1)],[1,2],margin,true),
 new:cut(newStreet.bounds,[3],margin,true)
}
// The outside footway on Dongsheng Road is a polygon with one hole.
// Open both rings across the junction and join the two kerb ends.
export function openFootway([outer,inner]){
 const inset=cut(inner,[0,4,6,8,10,18],10.93)
 return cut(outer,[0,4,6,8,10,18],10.93).map(line=>{
  const [x,z]=line.at(-1)
  const score=([pt])=>hypot(pt[0]-x,pt[1]-z)
  return [[...line,...inset.slice().sort((a,b)=>score(a)-score(b))[0]]]
 })
}
function strip(p,offset){
 return p.map((pt,i)=>{
  const a=i?angle(p[i-1],pt):angle(pt,p[1]),b=i<p.length-1?angle(pt,p[i+1]):a
  return move(...pt,(a+b)/2,0,offset/cos((a-b)/2))
 })
}
const edges=schoolLinks.map(({p},i)=>[-1,1].map((s,j)=>{
 const path=strip(p,s*margin)
 const start=ends[2*i].corners[j],end=ends[2*i+1].corners[j]
 // Don't let the first point double back inside the old ring.
 return [start,...path.slice(1,-1).filter(q=>i||q[0]>950),end]
}))
export const guardrails=edges.flat()
export function nearLink(x,z){
 for(const {p} of schoolLinks)for(let i=1;i<p.length;i++){
  const [u,v]=p[i-1],[a,b]=p[i],dx=a-u,dz=b-v
  const t=Math.max(0,Math.min(1,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
  if((x-u-t*dx)**2+(z-v-t*dz)**2<23**2)return true
 }
 return false
}
export function buildLinks(){
 for(const [i,{p,w}]of schoolLinks.entries()){
  const half=w/2
  function ribbon(mat,lo,hi,y,color,trim=false){
   const l=strip(p,lo),r=strip(p,hi)
   if(trim){
    const a=ends[i*2].a
    l[0]=move(...l[0],a,11);r[0]=move(...r[0],a,11)
   }
   const at=([x,z])=>[x,y,z]
   let u=0
   for(let j=1;j<p.length;j++){
    const d=hypot(l[j][0]-l[j-1][0],l[j][1]-l[j-1][1])/5.5
    quad(mat,at(r[j-1]),at(r[j]),at(l[j]),at(l[j-1]),color,[u,0,u+d,(hi-lo)/5.5])
    u+=d
   }
  }
  ribbon('road',-half,half,.002,0xffffff)
  for(const s of [-1,1]){
   const b=half*s
   ribbon('paving',Math.min(b,margin*s),Math.max(b,margin*s),.112,0xe4dfd1,i!==1)
   ribbon('paint',b-s*.43-.085,b-s*.43+.085,.012,0xf5f3e2,i!==1)
   ribbon('paint',s*.175-.075,s*.175+.075,.012,0xedb436,i!==1)
   const kerb=strip(p,b)
   eachLine(kerb,(x,z,u,v,a,d,k)=>{
    const t=i!==1&&!k?11:0
    if(d<=t)return
    const [m,n]=move(x,z,a,(d+t)/2)
    box(m,.041,n,d-t+.017,.152,.17,0xc4c0b7,a,'build')
   },false)
  }
  let mark=i?2:15
  eachLine(p,(x,z,u,v,a,d)=>{
   for(;mark<d;mark+=12)for(const side of [-1,1]){
    const [m,n]=move(x,z,a,mark,side*4.12)
    patch('paint',m,.013,n,5,.16,a,0xf6f4e4)
   }
   mark-=d
  },false)
 }
 for(const p of guardrails)eachLine(p,(x,z,u,v,a,d)=>{
  box((x+u)/2,.73,(z+v)/2,d+.025,.29,.16,0x9da7a5,a,'build')
  for(let t=0;t<d-.01;t+=4.5){
   const [m,n]=move(x,z,a,t)
   box(m,.39,n,.135,.97,.135,0x818888,a,'lampPost')
   box(m,.91,n,.165,.1,.19,0xf9b445,a,'lampPost')
  }
 },false)
}
