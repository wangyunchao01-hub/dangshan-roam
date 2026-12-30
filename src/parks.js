import {detailRail} from './jt-light.js'
import {jtPreview,jtWeight} from './jt-mode.js'
import * as T from 'three'
import p from './civic-space.js'
import {gardenFurniture} from './garden.js'
import {tex,poly,patch,quad,box,eachLine,move,cos,sin,PI} from './geom.js'

export function parkMaterials(){
 let seed=174
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const turf=tex(512,512,(g,w,h)=>{
  g.fillStyle='#93ae66';g.fillRect(0,0,w,h)
  for(let i=0;i<3400;i++){
   const x=rand()*w,z=rand()*h,r=1+rand()*17
   g.fillStyle=i%2?'#40602c12':'#eae39212'
   for(let a of [x,x>256?x-w:x+w])for(let b of [z,z>256?z-h:z+h]){
    g.beginPath();g.arc(a,b,r,0,PI*2);g.fill()
   }
  }
  for(let i=0;i<44000;i++){
   g.fillStyle=i%2?'#47572a6a':'#e5e99371'
   g.fillRect(rand()*w,rand()*h,1.1,1+rand()*3.5)
  }
 })
 const planks=tex(512,512,(g,w,h)=>{
  for(let j=0;j<20;j++){
   let x=j*w/20
   g.fillStyle=['#ac7952','#b48559','#b57c50','#a8704b'][Math.floor(rand()*4)]
   g.fillRect(x,0,w/20+1,h);g.fillStyle='#583825';g.fillRect(x,0,1.5,h)
   for(let l=0;l<175;l++){
    g.fillStyle=l%2?'#37140020':'#ffeead28'
    g.fillRect(x+rand()*25,rand()*510,.77,rand()*55)
   }
   for(let z of [26,486]){g.fillStyle='#684634';g.fillRect(x+10,z,2.5,2.5)}
  }
 })
 const granules=tex(256,256,(g,w,h)=>{
  g.fillStyle='#eee';g.fillRect(0,0,w,h)
  for(let j=0;j<24000;j++){
   g.fillStyle=j%3?'#ffffff80':'#6f6f6f60';g.fillRect(rand()*w,rand()*h,1.3,1.3)
  }
 })
 const make=map=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
 return {lawn:make(turf),walk:make(granules),woodwalk:make(planks)}
}
// A continuous strip with mitered joins. Orient the plank grain across the span.
function ribbon(path,width,y,m,color,offset=0){
 const pts=[]
 let d=0
 for(let i=0;i<path.length;i++){
  let [x,z]=path[i],[a,b]=path[Math.max(0,i-1)],[c,e]=path[Math.min(i+1,path.length-1)]
  d+=Math.hypot(x-a,z-b)
  let ang=Math.atan2(e-z,c-x),prev=Math.atan2(z-b,x-a)
  if(i===0)prev=ang
  if(i===path.length-1)ang=prev
  let bis=Math.atan2(sin(ang)+sin(prev),cos(ang)+cos(prev)),gain=1/Math.max(.58,cos(ang-bis))
  const at=t=>{let [u,v]=move(x,z,bis,0,gain*(t+offset));return [u,y,v]}
  pts.push([at(width*.5),at(-width*.5),d])
 }
 for(let i=1;i<pts.length;i++){
  const [a,b,s]=pts[i-1],[c,d,t]=pts[i]
  quad(m,a,c,d,b,color,[s/3.2,0,t/3.2,1])
 }
}
function rail(x,z,u,v,a,d){
 if(jtPreview&&jtWeight(x,z)>.8)return detailRail(x,z,u,v,a,d)
 const [cx,cz]=[(x+u)*.5,(z+v)*.5]
 box(cx,.05,cz,d+.07,.23,.15,0x543d31,a,'build')
 box(cx,1.155,cz,d+.07,.095,.119,0x865337,a,'lampPost')
 for(let y of [.47,.75])box(cx,y,cz,d+.06,.05,.058,0x58534d,a,'lampPost')
 let n=Math.ceil(d/2.38)
 for(let i=0;i<n;i++){
  let [m,k]=move(x,z,a,d*i/n)
  box(m,.611,k,.113,1.129,.113,0x694636,a,'lampPost')
  box(m,-.742,k,.21,1.6,.21,0x675141,a,'build')
 }
}
export function buildPark(){
 ribbon(p.grove[0],1.55,.039,'paving',0xe1d1aa)
 for(const rings of p.joints)poly('paint',rings,.039,0x948e86)
 for(const rings of p.courts)poly('paving',rings,.031,0xf2ebe0,5.6)
 for(const rings of p.paved)poly('paving',rings,.009,0xe0ddda,5.4)
 for(const rings of p.yards)poly('lawn',rings,.006,0xe2e7c7,7.4)
 for(const rings of p.lawn)poly('lawn',rings,.008,0xfff9ed,8.3)
 for(const rings of p.plazas)poly('paving',rings,.036,0xe8ddc3,5.6)
 for(let [i,[k,path,w]]of p.paths.entries()){
  const y=[.08,.08,.06,.157,.044][k]+.000036*i
  ribbon(path,w,y,k===3?'woodwalk':k===2?'paving':'walk',[0xce684b,0x539cbf,0xfff3e0,0xffffff,0xd4ba99][k])
  if(k<2){
   for(let s of [-1,1])ribbon(path,.083,y+.004,'paint',0xfff6da,s*(w/2-.174))
   let next=3
   eachLine(path,(x,z,u,v,a,d)=>{
    for(;next<d;next+=4.8){
     let [m,n]=move(x,z,a,next)
     patch('paint',m,y+.005,n,1.45,.059,a,0xf2eaca)
    }
    next-=d
   },false)
  }
 }
 for(let line of p.rails)eachLine(line,rail,false)
 gardenFurniture(p.objects)
 const fan=(m,x,y,z,r,c,k=8)=>{
  for(let i=0;i<k;i+=2){
   const pt=j=>[x+cos(PI*2*j/k)*r,y,z+sin(PI*2*j/k)*r]
   quad(m,[x,y,z],pt(i+2),pt(i+1),pt(i),c)
  }
 }
 for(let [i,[x,z]]of p.lilies.entries()){
  for(let j=0;j<9;j++){
   let [u,v]=move(x,z,2.4*j+i,.17*j)
   fan('detail',u,-1.14+j*.008,v,.26+.036*(j%4),[0x628839,0x74973e,0x8fa54d,0x407642][(i+j)%4])
   if(j===1&&i%2===0){
    for(let k=0;k<6;k++){
     let [a,b]=move(u,v,k*PI/3,.074)
     box(a,-1.015,b,.162,.14,.091,k%2?0xffded5:0xe78191,k*PI/3,'detail')
    }
    fan('detail',u,-.925,v,.063,0xf7c763)
   }
  }
 }
 // Iris and flowering groundcover in clusters, with low foliage below the blossom.
 for(let [i,[x,z,a]] of p.flowers.entries()){
  if(jtPreview&&jtWeight(x,z)>.2)continue
  const hue=[0x8f74b6,0xe6ab59,0xf7ede3,0xde6876][i%4]
  for(let j=0;j<13;j++){
   const [u,v]=move(x,z,a+j*2.4,.54+.049*j)
   const y=.35+sin(j*1.17)*.1
   for(let k=0;k<2;k++){
    const t=a+j+k*PI/2,[l,h]=move(u,v,t,.34),[r,b]=move(u,v,t,-.34)
    quad('detail',[l,.01,h],[r,.01,b],[.72*r+.28*u,y,.72*b+.28*v],[.72*l+.28*u,y,.72*h+.28*v],(j+k)%2?0x62803c:0x7f9c46)
   }
   fan('detail',u,y+.013,v,.102,hue,6)
  }
 }
}
