import layout from './river-course.json' with {type:'json'}
import {move,quad,box,pole,tex,wall} from './geom.js'
import * as T from 'three'
const {abs,atan2,cos,sin,max,sqrt,PI}=Math
export const arches=layout.bridges.map(([name,x,z,dx,dz,lane,span,half])=>{
 const a=atan2(dz,dx),c=cos(a),s=sin(a)
 const local=(X,Z)=>[(X-x)*c+(Z-z)*s,(Z-z)*c-(X-x)*s]
 const at=(u,v,y)=>[x+c*u-s*v,y,z+s*u+c*v]
 return {x,z,name,lane,span,half,a,local,at,width:lane+3.4,
  height:u=>2.98*max(0,1-(u/103)**2)**2,
  vault:u=>abs(u)>span?-1.52:-.42+2.91*sqrt(max(0,1-(u/span)**2))}
})
export function bridgeHeight(x,z){
 for(const b of arches){
  if(abs(x-b.x)>122||abs(z-b.z)>122)continue
  const [u,v]=b.local(x,z)
  return b.height(Math.hypot(u,max(0,abs(v)-b.width)))
 }
 return 0
}
export function placeOnRoad(group,x,z,heading,isCar=false){
 const y=bridgeHeight(x,z)
 const slope=(axis,d)=>atan2(bridgeHeight(x+cos(axis)*d,z+sin(axis)*d)-bridgeHeight(x-cos(axis)*d,z-sin(axis)*d),d*2)
 group.rotation.order='YXZ'
 group.rotation.y=-heading-(isCar?PI/2:0)
 const pitch=y?slope(heading,isCar?1.525:.8):0,roll=y?slope(heading+PI/2,.84):0
 group.rotation.x=isCar?pitch:-roll
 group.rotation.z=isCar?roll:pitch
 return y
}
// Clip the previous road, kerbs and parapets only where replaced. The
// original city geometry may have triangles spanning several blocks.
export function cutDecks(groups){
 const layers=new Set(['road','paint','paving','solid','build','detail','lampPost','board','jtSteel','jtOak'])
 for(const g of groups.values()){
  if(['beyond','water','pond'].includes(g.m))continue
  const {p,ind,uv,c}=g
  const intersect=(a,b,t)=>{
   const k=p.length/3
   for(const [arr,n] of [[p,3],[c,3],[uv,2]])for(let j=0;j<n;j++)arr.push(arr[a*n+j]*(1-t)+arr[b*n+j]*t)
   return k
  }
  if(layers.has(g.m))for(const B of arches){
   const {local,x,z,half,width}=B
   const out=[]
   for(let i=0;i<g.ind.length;i+=3){
    const a=g.ind[i],b=g.ind[i+1],d=g.ind[i+2]
    if(Math.max(p[3*a],p[3*b],p[3*d])<x-32||Math.min(p[3*a],p[3*b],p[3*d])>x+32||
       Math.max(p[3*a+2],p[3*b+2],p[3*d+2])<z-32||Math.min(p[3*a+2],p[3*b+2],p[3*d+2])>z+32){
     out.push(a,b,d);continue
    }
    let face=[a,b,d]
    for(const [axis,sign,r] of [[0,1,half-.1],[0,-1,half-.1],[1,1,width+.012],[1,-1,width+.012]]){
     if(!face.length)break
     const outside=[],rest=[]
     const gap=v=>local(p[v*3],p[v*3+2])[axis]*sign-r
     let j=face.at(-1),f=gap(j)
     for(const k of face){
      const h=gap(k)
      if((f>0)!==(h>0)){
       const edge=intersect(j,k,f/(f-h))
       rest.push(edge);outside.push(edge)
      }
      ;(h>0?outside:rest).push(k)
      j=k;f=h
     }
     for(let k=2;k<outside.length;k++)out.push(outside[0],outside[k-1],outside[k])
     face=rest
    }
   }
   g.ind=out
  }
  // Split long surface triangles on a common grid so lane markings and
  // pavements follow a smooth 206 m vertical curve at the junctions.
  const mesh=[],step=g.m==='build'||g.m==='solid'?5:2.5
  function split(face){
   let x=Infinity,z=Infinity,r=-Infinity,t=-Infinity
   for(const i of face){
    const a=p[3*i],b=p[3*i+2]
    x=Math.min(x,a);z=Math.min(z,b);r=max(r,a);t=max(t,b)
   }
   if((r-x>step+.001||t-z>step+.001)&&arches.some(b=>x<b.x+122&&r>b.x-122&&z<b.z+122&&t>b.z-122)){
    const axis=r-x>t-z?0:2,mid=Math.round((axis?t+z:r+x)/2/step)*step
    const pos=i=>p[3*i+axis]-mid,l=[],h=[]
    let a=face.at(-1),u=pos(a)
    for(const i of face){
     const v=pos(i)
     if(u*v<0){const k=intersect(a,i,u/(u-v));l.push(k);h.push(k)}
     if(v<=0)l.push(i)
     if(v>=0)h.push(i)
     a=i;u=v
    }
    split(l);split(h);return
   }
   for(let j=2;j<face.length;j++)mesh.push(face[0],face[j-1],face[j])
  }
  for(let j=0;j<g.ind.length;j+=3){
   const i=g.ind[j],k=g.ind[j+1],l=g.ind[j+2]
   if(Math.min(p[i*3+1],p[k*3+1],p[l*3+1])<1.6&&
      (abs(p[i*3]-p[l*3])+abs(p[i*3+2]-p[l*3+2])+abs(p[i*3]-p[k*3])+abs(p[i*3+2]-p[k*3+2])>step))split([i,k,l])
   else mesh.push(i,k,l)
  }
  g.ind=mesh
  for(let i=0;i<p.length;i+=3)p[i+1]+=bridgeHeight(p[i],p[i+2])*Math.min(1,max(0,(p[i+1]+1.21)/1.07))
 }
}
export function archMaterials(){
 const map=tex(1024,512,g=>{
  for(let i=0;i<4;i++){
   g.fillStyle='#504640';g.fillRect(0,i*128,1024,128)
   g.strokeStyle='#d9b685';g.lineWidth=3;g.strokeRect(9,i*128+8,1006,112)
   g.fillStyle='#f8d196';g.textAlign='center';g.font='bold 92px "STKaiti","Songti SC",serif'
   g.fillText(arches[i].name.split('').join('　'),512,i*128+97)
  }
 },false)
 return {archNames:new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})}
}
export function buildArches(){
 for(const [n,b] of arches.entries()){
  const {at,width:w,half:L,span:R,lane,a,height:H,vault:V}=b
  const run=(u,v,y)=>at(u,v,H(u)+y)
  const stone=0xb5ad9f,top=0xe2dcd0
  const N=2*Math.ceil(L/1.85)
  const steps=Array.from({length:N+1},(_,i)=>L*(i*2/N-1))
  const pavement=(m,u,v,l,r,h,color)=>quad(m,run(u,r,h),run(v,r,h),run(v,l,h),run(u,l,h),color,[u/5,l/5,v/5,r/5])
  const bar=(u,v,f,y,r,c)=>pole(...run(u,f,y),...run(v,f,y),r,c,8)
  for(let i=0;i<N;i++){
   const u=steps[i],v=steps[i+1]
   pavement('road',u,v,-lane,lane,.006,0xe7e8e6)
   for(const k of [-1,1]){
    const f=(w-.21)*k
    for(const [p,r,c] of [[.166,.073,0xf5bd58],[lane-.39,.09,0xf5f5ea],...(i%4<2?[[lane*.49,.08,0xf6f6ee]]:[])])
     pavement('paint',u,v,p*k-r,p*k+r,.017,c)
    pavement('paving',u,v,Math.min(k*lane,k*w),Math.max(k*lane,k*w),.133,0xf2eade)
    quad('build',run(u,k*lane,-.055),run(v,k*lane,-.055),run(v,k*lane,.133),run(u,k*lane,.133),top)
    bar(u,v,f,1.22,.098,0xe6ddca);bar(u,v,f,.405,.066,stone)
    for(let j=0;j<5;j++){
     const m=u+(v-u)*j/5
     box(...run(m,f,.774),j?.067:.237,j?.8:1.38,j?.086:.25,j?0x726e66:top,a)
     if(!j)box(...run(m,f,1.483),.32,.12,.32,0x9d9481,a)
    }
   }
  }
  // An elliptical barrel through the entire width, with stone voussoirs.
  const arc=Array.from({length:45},(_,i)=>-R*cos(PI*i/44))
  const slices=[-L,...steps.filter(u=>u> -L&&u< -R),...arc,...steps.filter(u=>u>R&&u<L),L]
  for(let j=1;j<slices.length;j++){
   const u=slices[j-1],v=slices[j],h=u< -R||v>R?-1.52:V(u),g=u< -R||v>R?-1.52:V(v)
   if(v-u<1e-5)continue
   quad('build',at(u,-w,h),at(v,-w,g),at(v,w,g),at(u,w,h),j%2?0x8e8677:0x918a7e)
   for(const k of [-1,1]){
    const f=w*k
    quad('build',at(u,f,h),at(v,f,g),run(v,f,.137),run(u,f,.137),stone)
    const ring=(t,r,y)=>at(t*r,f+.025*k,y)
    if(u>=-R&&v<=R)quad('build',ring(u,1,h),ring(v,1,g),ring(v,1.045,g+.32),ring(u,1.045,h+.32),j%2?0xd7d1c3:0xf1ead9)
    quad('build',run(u,f+.035*k,-.071),run(v,f+.035*k,-.071),run(v,f+.035*k,.16),run(u,f+.035*k,.16),top)
   }
  }
  for(const k of [-1,1]){
   for(const [p,y] of [[L,H(L)],[R,-.42]])
    quad('build',at(k*p,-w,-1.52),at(k*p,w,-1.52),at(k*p,w,y),at(k*p,-w,y),stone)
   const [x,,z]=at(0,k*(w+.065),0)
   wall('archNames',x,z,a+(k<0?PI:0),3.8,2.69,.45,0xffffff,[0,1-(n+1)/4,1,1-n/4])
   for(const i of [-1,1]){
    const f=k*(w-.2)
    box(...run(i*L,f,.82),.52,1.61,.52,stone,a)
    box(...run(i*L,f,1.68),.63,.15,.63,top,a)
    box(...run(i*L,f,1.99),.41,.49,.41,0xffe6ae,a,'glow')
    box(...run(i*L,f,2.29),.62,.12,.62,0x595753,a)
   }
  }
 }
}
