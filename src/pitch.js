// North-bank five-a-side pitch. Fit a 40.6 × 21.8 m enclosure to the
// mapped quadrilateral. Goals, gate positions, markings and colours inferred.
import {atan2,hypot,abs,sin,cos,PI,min,max,move,eachLine,patch,quad,box} from './geom.js'

const grass=.088,frame=0x206853,rail=0x429272,wire=0x38765d,white=0xf2f6df
const goalHalf=1.54,netDepth=1.18,gate=.83,top=4.7

function plan(field){
 const x=field.reduce((n,p)=>n+p[0],0)/field.length
 const z=field.reduce((n,p)=>n+p[1],0)/field.length
 let a=0,longest=0
 eachLine(field,(x,z,u,v,angle,d)=>{if(d>longest){longest=d;a=v<z?angle:angle+PI}})
 const p=field.map(([u,v])=>[(u-x)*cos(a)+(v-z)*sin(a),(v-z)*cos(a)-(u-x)*sin(a)])
 // The support of a centred rectangle in every edge normal must stay
 // within that edge's signed distance, including a margin for post shoes.
 let scale=1
 eachLine(p,(u,v,y,t,angle,d)=>{
  const dx=y-u,dz=t-v
  scale=min(scale,(abs(u*dz-v*dx)-.235*d)/(abs(dz)*20.3+abs(dx)*10.9))
 })
 const L=20.3*scale,W=10.9*scale,l=L-1.83,w=W-1.1
 const at=(u,v)=>move(x,z,a,u,v)
 // Runs are shared between the rendered fence and the physics grid.
 // Leave a walkable gap at each of the two red-path approaches.
 const south=-5.35*scale,east=-5.2*scale
 const gaps=[[-L,south-gate,-L,south+gate],[east-gate,W,east+gate,W]]
 const runs=[[-L,-W,L,-W],[L,-W,L,W],[-L,-W,-L,south-gate],
             [-L,south+gate,-L,W],[-L,W,east-gate,W],[east+gate,W,L,W]]
 return {L,W,l,w,a,at,runs,gaps,goals:goalLines(l)}
}

function goalLines(l){
 const goals=[]
 for(const sign of [-1,1]){
  const front=sign*l,rear=sign*(l+netDepth)
  for(const v of [-goalHalf,goalHalf])goals.push([front,v,rear,v])
  goals.push([rear,-goalHalf,rear,goalHalf])
 }
 return goals
}

export function fence(field){
 const {at,runs,goals}=plan(field)
 return [...runs,...goals].map(([u,v,x,z])=>[...at(u,v),...at(x,z)])
}

export function cage(field){
 const {L,W,l,w,a,at,runs,gaps}=plan(field)
 const xyz=(u,v,h)=>{const [x,z]=at(u,v);return [x,h,z]}
 const slab=(u,v,y,length,width,h,c,m='build')=>{
  const [x,z]=at(u,v);box(x,y,z,length,h,width,c,a,m)
 }
 const flat=(u,v,y,length,width,c,m='paint')=>{
  const [x,z]=at(u,v);patch(m,x,y,z,length,width,a,c)
 }
 slab(0,0,-.026,2*L+.32,2*W+.32,.204,0xa1a89c)
 flat(0,0,grass-.007,2*L+.09,2*W+.09,0x277051,'build')
 const band=(2*L-.06)/12
 for(let k=0;k<12;k++)flat((k-5.5)*band,0,grass,band,2*W-.06,k%2?0x4b995b:0x3b8b59,'build')
 const paint=grass+.012
 const mark=(u,v,length,width)=>flat(u,v,paint,length,width,white)
 const arc=(u,v,r,A,B,count,weight=.095)=>{
  const pt=(i,t)=>xyz(u+cos(A+(B-A)*i/count)*t,v+sin(A+(B-A)*i/count)*t,paint)
  const lo=max(0,r-weight*.5),hi=r+weight*.5
  for(let i=0;i<count;i++)quad('paint',pt(i,lo),pt(i+1,lo),pt(i+1,hi),pt(i,hi),white)
 }
 const spot=(u,v)=>arc(u,v,.068,0,2*PI,14,.136)
 mark(0,0,.1,2*w);arc(0,0,3,0,2*PI,54);spot(0,0)
 for(let j of [-1,1]){
  mark(0,j*w,2*l+.1,.1);mark(j*l,0,.1,2*w)
  mark(j*(l-6),0,.095,2*goalHalf);spot(j*(l-6),0);spot(j*(l-10),0)
  for(let k of [-1,1]){
   const start=j>0?PI:0
   arc(j*l,k*goalHalf,6,start,start-j*k*PI/2,28)
   arc(j*l,k*w,.29,start,start+j*k*PI/2,8,.08)
  }
 }

 // Two interlaced families of diagonal ribbons form chain-link mesh.
 // The close-up material is culled in the overview, the frames stay visible.
 function mesh(u,v,x,z,lo,hi){
  const d=hypot(x-u,z-v)
  const pt=(s,y)=>xyz(u+(x-u)*s/d,v+(z-v)*s/d,y)
  for(let sign of [-1,1]){
   const slope=sign*.74
   for(let s=min(0,-slope*(hi-lo));s<d+max(0,-slope*(hi-lo));s+=.23){
    const h0=lo-s/slope,h1=lo+(d-s)/slope
    const H=max(lo,min(h0,h1)),K=min(hi,max(h0,h1))
    if(K-H<.015)continue
    const b=s+(H-lo)*slope,e=s+(K-lo)*slope
    quad('lampPost',pt(b-.008,H),pt(b+.008,H),pt(e+.008,K),pt(e-.008,K),wire)
   }
  }
 }
 const posts=new Set()
 for(const [u,v,x,z] of runs){
  const n=Math.ceil(hypot(x-u,z-v)/3.05),midX=(u+x)/2,midZ=(v+z)/2
  for(let i=0;i<=n;i++){
   const t=u+(x-u)*i/n,b=v+(z-v)*i/n,key=t.toFixed(3)+','+b.toFixed(3)
   if(posts.has(key))continue
   posts.add(key)
   slab(t,b,.16,.19,.19,.19,0x829386)
   slab(t,b,top/2,.093,.093,top,frame)
   slab(t,b,top+.022,.12,.12,.055,rail)
  }
  for(let H of [.24,2.36,top-.05]){
   slab(midX,midZ,H,abs(x-u)+.055,abs(z-v)+.055,.057,frame)
  }
  mesh(u,v,x,z,.24,top-.05)
 }
 for(let [u,v,x,z] of gaps){
  const p=(x+u)*.5,q=(z+v)*.5
  for(let H of [2.36,top-.05])slab(p,q,H,abs(x-u)+.085,abs(z-v)+.085,.085,rail)
  mesh(u,v,x,z,2.4,top-.05)
  for(let [g,h]of [[u,v],[x,z]])slab(g,h,1.48,.103,.103,.43,0xeac875)
  flat(p,q,paint,abs(x-u)+.16,abs(z-v)+.16,0xf2c556)
 }

 drawGoals(l,xyz,slab,grass)
}

// Illustrative open pitches. Use the existing 53 x 26 m markings, including
// the two penalty areas. The goals share a plan with the collision model.
const halfLength=26.5
export function openGoalLines(x,z){
 return goalLines(halfLength).map(([a,b,u,v])=>[x+a,z+b,x+u,z+v])
}
export function openPitch(x,z){
 const h=.042,l=halfLength
 const xyz=(u,v,y)=>[x+u,y,z+v]
 const slab=(u,v,y,w,d,t,c)=>box(x+u,y,z+v,w,t,d,c,0,'build')
 // Butt the strips together so a second turf plane cannot flicker through.
 for(const k of [-1,1]){
  slab(28*k,0,h-.08,3,29,.16,0x3c7357)
  slab(0,13.75*k,h-.08,53,1.5,.16,0x3c7357)
 }
 for(let j=0;j<12;j++){
  const w=l/6
  slab((j-5.5)*w,0,h-.08,w,26,.16,j%2?0x438660:0x4b9066)
 }
 const mark=(u,v,w,d)=>patch('paint',x+u,h+.014,z+v,w,d,0,white)
 const arc=(u,v,r,start,sweep,n)=>{
  const pt=(i,b)=>xyz(u+b*cos(start+sweep*i/n),v+b*sin(start+sweep*i/n),h+.014)
  for(let i=0;i<n;i++)quad('paint',pt(i,r-.068),pt(i+1,r-.068),pt(i+1,r+.068),pt(i,r+.068),white)
 }
 mark(0,0,.136,26);arc(0,0,4.7,0,2*PI,72);mark(0,0,.23,.23)
 for(const sign of [-1,1]){
  mark(0,sign*13,53,.136);mark(sign*l,0,.136,26)
  mark(sign*18.5,0,.136,14);mark(sign*20.5,0,.22,.22)
  for(const k of [-1,1]){
   mark(sign*22.5,k*7,8,.136)
   arc(sign*l,13*k,.65,sign>0?PI:0,sign*k*PI/2,10)
  }
 }
 drawGoals(l,xyz,slab,h)
}

function drawGoals(l,xyz,slab,grass){
 // Goal mouths are open. The rear net rakes back from the top support.
 for(let j of [-1,1]){
  const u=j*l,h=grass+2,net=0xe4ece0
  for(let k of [-1,1]){
   const v=k*goalHalf
   slab(u,v,grass+1,.085,.085,2,white)
   for(let y of [.4,1,1.6])slab(u,v,grass+y,.09,.09,.28,0xd65038)
   slab(u+j*.34,v,h,.68,.044,.043,white)
   slab(u+j*netDepth*.5,v,grass+.036,netDepth,.047,.055,white)
  }
  slab(u,0,h, .085,2*goalHalf+.085,.085,white)
  for(let i of [-2,-1,0,1,2])slab(u,.6*i,h,.09,.3,.09,0xd65038)
  slab(u+j*.68,0,h,.044,2*goalHalf,.045,white)
  const B=(v,t)=>xyz(u+j*(netDepth-(netDepth-.68)*t),v,grass+t*2)
  const T=(v,d)=>xyz(u+j*d,v,h)
  for(let i=0;i<=22;i++){
   const v=goalHalf*(i/11-1)
   quad('lampPost',B(v-.007,0),B(v+.007,0),B(v+.007,1),B(v-.007,1),net)
   quad('lampPost',T(v-.007,0),T(v+.007,0),T(v+.007,.68),T(v-.007,.68),net)
  }
  for(let i=1;i<=5;i++){
   let d=i*.136
   quad('lampPost',T(-goalHalf,d),T(goalHalf,d),T(goalHalf,d+.014),T(-goalHalf,d+.014),net)
  }
  for(let i=0;i<15;i++){
   const t=i/15,end=t+.007
   quad('lampPost',B(-goalHalf,t),B(goalHalf,t),B(goalHalf,end),B(-goalHalf,end),net)
   for(let v of [-goalHalf,goalHalf])quad('lampPost',xyz(u,v,grass+2*t),B(v,t),B(v,end),xyz(u,v,grass+2*end),net)
  }
  for(let v of [-goalHalf,goalHalf])for(let i=1;i<=6;i++){
   const t=i/6,b=netDepth*t,r=.68*t
   quad('lampPost',xyz(u+j*b,v,grass),xyz(u+j*(b+.015),v,grass),T(v,r+.015),T(v,r),net)
  }
 }
}
