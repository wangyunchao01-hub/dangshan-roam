import {pilotMaterials,pilotTrim,detailed,pilotDoor} from './pilot.js'
// River-exterior blocks. One atlas and one material per spatial batch. Bands
// share a horizontal repeat and wrap vertically by whole floors, not windows.
// Store signs describe types of goods, not geocoded businesses.
import * as T from 'three'
import {tex,eachLine,move,panel,poly,quad} from './geom.js'
const S=2048, M='outer', plain=[.5,.015,.5,.015], white=0xffffff
const {min,max,round,cos,sin}=Math
const uv=(col,cols,y,h,pad=1.5)=>[col/8+pad/S,1-(y+h-pad)/S,(col+cols)/8-pad/S,1-(y+pad)/S]
const shopNames=['砀山酥梨','面 食','布艺窗帘','生鲜果蔬','糕点','服装','五金水电','书画装裱',
 '眼 镜','水饺','电动车维修','文具用品','干货炒货','日用百货','茶 叶','鞋帽']
const shopColors=['#154e3f','#a5402d','#475b70','#227364','#99342b','#54565a','#244377','#412f2b',
 '#195367','#913124','#3a577e','#3f6965','#9f532b','#764442','#38574e','#394754']
const walls=[0xf3e4d0,0xe7ded1,0xe6d0bb,0xd1c7b9,0xece8db,0xe8d6c2,0xe6e5e0,0xdec0a2]
const towers=[0xede3d4,0xf3eee7,0xd6c5b2,0xd1d3cc,0xe6c69f,0xe5d9ca,0xf3e8d2,0xe9d5c3]
const roofs={blue:[0x518397,0x477998,0x417caa],rust:[0x985240,0xad694e,0x804a3b],
 grey:[0x999b9a,0x838582,0x787c80],light:[0xb7b2a9,0xbfb9ae,0xd0c9bb]}

// Texture cells: four low-rise floors, six apartment floors and two shop rows.
// A reduced-resolution emissive mask leaves window frames and walls unlit.
export function outerMaterials(){
 const light=tex(512,512,g=>{g.fillStyle='black';g.fillRect(0,0,512,512)})
 const l=light.image.getContext('2d')
 l.scale(.25,.25)
 const map=tex(S,S,g=>{
  const R=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
  const G=(x,y,w,h,c)=>{l.fillStyle=c;l.fillRect(x,y,w,h)}
  const glass=(x,y,w,h,seed,on)=>{
   const a=g.createLinearGradient(x,y,x+w*.18,y+h)
   a.addColorStop(0,'#293a43')
   a.addColorStop(.28,['#7a939b','#8aabb4','#647983','#566b75'][seed%4])
   a.addColorStop(1,'#27363e')
   R(x,y,w,h,a)
   if(seed%5<2)R(x+1,y,w*.47,h,['#ebe3c46b','#b69c75a0'][seed%2])
   if(on)G(x+1,y+1,w-2,h-2,['#ffc876','#ffe6a9','#bad9dd'][seed%3])
  }
  R(0,0,S,S,'white')
  for(let j=0;j<10;j++)for(let i=0;i<8;i++){
   const high=j>=4,seed=i*71+j*13+j*i*3
   const bay=high?(i%4===0||i%4===3):(i%3===0)
   const x=i*256,y=j*160
   const a=bay?10:(high?34:45),b=bay?245:(high?212:199),t=y+(high?15:25),H=high?112:87
   const div=bay?4:3,p=(b-a)/div
   R(x,y,256,160,high?'#f5f5f2':'#faf9f4')
   R(x,y,256,3,'#b1b2b1')
   R(x,y+4,256,8,'#0000000a')
   for(let q=1;q<5;q++)R(x,y+q*32,256,1,'#81756922')
   if(high&&i%4===2){
    R(x,y,12,160,'#a39488');R(x+13,y,4,160,'white')
   }
   if(high&&bay)R(x,y,256,160,'#b2aea9')
   R(x+a-5,t-5,b-a+10,H+11,'#7e7c75')
   R(x+a-3,t-3,b-a+6,H+7,'#e2e3df')
   for(let k=0;k<div;k++){
    let u=x+a+k*p
    glass(u,t,p-3,H,seed+k*5,seed%5===1&&k<3||seed%9===2)
    R(u,t+H*.28,p-2,2,'#b2babe')
    R(u,t,p-3,4,'#14262c7f')
    R(u,t+H-4,p-3,3,'#18282f77')
   }
   R(x+a-7,t+H+4,b-a+14,5,'#ffffff')
   R(x+a-7,t+H+9,b-a+14,3,'#817c79')
   if(bay){
    R(x+2,y+87,252,4,'#454b50')
    for(let k=0;k<20;k++)R(x+6+k*12.8,y+90,2,43,'#52585c')
    R(x+2,y+129,252,17,high?'#706461':'#d7d1c7')
    R(x,y+144,256,4,'#f9faf7');R(x,y+148,256,5,'#797773')
   }else if(seed%4!==0){
    R(x+199,y+103,54,34,'#595b59')
    R(x+197,y+100,53,33,'#e4e1d8')
    R(x+202,y+103,26,25,'#8a908e')
    for(let k=0;k<7;k++)R(x+202,y+104+k*3.6,26,1.3,'#cfcec6')
    R(x+232,y+105,12,4,'#81979a')
   }
  }
  for(let i=0;i<16;i++){
   const x=i%8*256,y=1600+(i>>3)*192
   R(x,y,256,192,'#4d4946')
   R(x+6,y+5,244,48,shopColors[i])
   R(x+6,y+51,244,2,'#f4cf8b')
   G(x+9,y+7,238,42,'#602e16')
   g.fillStyle='#fff1d0';g.font='bold 30px "PingFang SC","Microsoft YaHei",sans-serif'
   g.textBaseline='middle';g.textAlign='center';g.fillText(shopNames[i],x+128,y+30,219)
   G(x+11,y+56,234,3,'#ffdc83')
   R(x+8,y+54,240,3,'#f6e5ac')
   if(i%6===2){
    R(x+8,y+62,240,125,'#b5b7b7')
    for(let j=0;j<16;j++){
     R(x+8,y+63+j*7.5,240,1.5,'#828588')
     R(x+8,y+65+j*7.5,240,1,'#d7d6d3')
    }
    R(x+116,y+156,24,4,'#393c3e')
   }else{
    for(let j=0;j<5;j++){
     let u=x+9+48*j
     glass(u,y+61,45,119,i+j,false)
     G(u+1,y+63,43,45,i%3?'#ac7e4f':'#708181')
     R(u,y+63,45,3,'#eed9b3')
     if(j===2){
      R(u+5,y+115,3,24,'#f8ead8');R(u,y+85,45,3,'#bdb8af')
     }else{
      for(let k=0;k<2;k++){
       let v=y+163-k*23
       R(u,v,45,3,'#bdab97')
       for(let q=0;q<5;q++)R(u+1+q*9,v-11-(q*j)%7,7,11+(q*j)%7,
          ['#b06a49','#76946b','#d7b477','#b6a18b'][(q*i+k+j)%4])
      }
     }
    }
    R(x+10,y+83,236,13,'#f3e9db22')
   }
   R(x,y+185,256,7,'#91857d')
  }
 })
 light.needsUpdate=true
 return {...pilotMaterials(),outer:new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
    emissive:0xffffff,emissiveMap:light,emissiveIntensity:.035})}
}
function roofPlanes(r,H,color,trim){
 const [x,z,w,d,a]=r
 const A=w/2,B=d/2,R=H+min(2.55,d*.155)
 const P=(i,j,h)=>[x+i*cos(a)-j*sin(a),h,z+i*sin(a)+j*cos(a)]
 for(const s of [-1,1]){
  quad(M,P(-A*s,B*s,H),P(A*s,B*s,H),P(A*s,0,R),P(-A*s,0,R),color,plain)
  const apex=P(A*s,0,R)
  quad(M,P(A*s,B*s,H),P(A*s,-B*s,H),apex,apex,trim,plain)
 }
}
// Place a mechanical penthouse only when every exterior edge leaves the
// complete roof cap on the inside. Thin and concave fragments stay bare.
function roofHouse(p,H,seed){
 let x=0,z=0,r=Infinity,span=0,a=0
 for(let [u,v] of p){x+=u;z+=v}
 x/=p.length;z/=p.length
 eachLine(p,(u,v,j,k,theta,d)=>{
  r=min(r,((j-u)*(z-v)-(k-v)*(x-u))/d)
  if(d>span){span=d;a=theta}
 })
 if(r<2.88)return
 const A=min(3.45,r*.76),B=A*.58,h=H+1.58
 const P=(i,j,y)=>[x+i*cos(a)-j*sin(a),y,z+i*sin(a)+j*cos(a)]
 for(const s of [-1,1]){
  quad(M,P(-A*s,B*s,H),P(A*s,B*s,H),P(A*s,B*s,h),P(-A*s,B*s,h),0xc9beaa,plain,.69)
  quad(M,P(A*s,B*s,H),P(A*s,-B*s,H),P(A*s,-B*s,h),P(A*s,B*s,h),0xada596,plain,.73)
 }
 quad(M,P(-A-.11,B+.11,h),P(A+.11,B+.11,h),P(A+.11,-B-.11,h),P(-A-.11,-B-.11,h),0x8d867c,plain)
 if(seed%2)for(let i=-2;i<=2;i++){
  let t=i*A*.33
  quad(M,P(t-.27,B*.65,h+.055),P(t+.27,B*.65,h+.055),P(t+.27,-B*.65,h+.28),P(t-.27,-B*.65,h+.28),0x426380,plain)
 }
}
export function outerBuilding(p,floors,style,id,meta,fit=null){
 const [tone,front=-1,roof]=meta||[]
 const high=style==='tower'||floors>=9||detailed(id)
 const H=floors*3.08+1.1
 const seed=(Math.imul((+id||0)+1,1597334677)^Math.imul(round(p[0][0]*10),63689)^round(p[0][1]*10))>>>0
 const base=(high?towers:walls)[seed%8],top=(roofs[tone]||roofs.grey)[(seed>>>5)%3]
 // Reuse the wall batch for roofs. Nonrectangular footprints retain a flat
 // triangulated cap so short clipped edges never open holes below a gable.
 if(p.length===4&&p.every(([x,z],i)=>{
   const [u,v]=p[(i+1)%4],[w,q]=p[(i+2)%4]
   return (u-x)*(q-z)-(v-z)*(w-x)>0
 })){
  quad(M,[p[3][0],H,p[3][1]],[p[2][0],H,p[2][1]],[p[1][0],H,p[1][1]],[p[0][0],H,p[0][1]],top,plain)
 }else poly(M,[p],H,top,1,()=>[.5,.015])
 if(roof&&floors<=4)roofPlanes(roof,H,top,base)
 else if(style!=='ridge'&&(high||floors>=5&&seed%3===0))roofHouse(p,H,seed)
 pilotTrim(p,floors,id)
 eachLine(p,(x,z,u,v,a,d,i)=>{
  const street=i===front&&d>=4.3, start=street?1:0
  const pnt=(t,y,b)=>[x+t*cos(a)+b*sin(a),y,z+t*sin(a)-b*cos(a)]
  const band=(l,r,y,h,b,color)=>{
   quad(M,pnt(r,y,b),pnt(l,y,b),pnt(l,y+h,b),pnt(r,y+h,b),color,plain)
  }
  const ledge=(l,r,y,b,color)=>{
   quad(M,pnt(r,y,b),pnt(l,y,b),pnt(l,y,0),pnt(r,y,0),color,plain)
  }
  const caps=high?6:4,cols=max(1,round(d/(high?3.45:3.93))),offset=((seed>>>4)+i*3)%8
  if(d<2.05){
   panel(M,u,v,x,z,-.14,H+.14,base,plain,.63);return
  }
  for(let k=start;k<floors;k+=caps){
   let n=min(caps,floors-k),y=k?1.1+k*3.08:-.14
   let j=high?4:0
   if(n<caps)j+=(seed+i+k)%(caps+1-n)
   panel(M,u,v,x,z,y,1.1+(k+n)*3.08-y,base,uv(offset,cols,j*160,n*160),k?1:.79)
  }
  if(street){
   const bays=max(1,round(d/6.7)),w=d/bays
   for(let b=0;b<bays;b++){
    let index=(seed+11*b+3*i)%16
    panel(M,...move(x,z,a,(b+1)*w),...move(x,z,a,b*w),-.14,4.32,
       white,uv(index%8,1,1600+(index>>3)*192,192,2),.72)
    if((seed+b)%3===0){
     const shade=[0x9e4437,0x4a7065,0x324968,0x93593a][(seed+b)%4]
     let l=w*b+.12,r=l+w-.24
     quad(M,pnt(r,2.76,.89),pnt(l,2.76,.89),pnt(l,2.96,0),pnt(r,2.96,0),shade,plain)
     band(l,r,2.58,.18,.89,shade)
    }
   }
   ledge(0,d,4.22,.4,0xebdfce);band(0,d,4.04,.18,.4,0xc8b89e)
  }
  if((high||fit)&&d>13){
   // Subdivide the long elevations vertically; all bays share the same
   // floor-to-floor height as the collision shell.
   const b=street?4.2:.03
   for(let j=1;j<cols;j+=4){
    let t=j*d/cols
    band(t-.21,t+.21,b,H-b,.28,0xc7b59d)
    for(let edge of [t-.21,t+.21])quad(M,pnt(edge,b,0),pnt(edge,b,.28),pnt(edge,H,.28),pnt(edge,H,0),0x897d71,plain)
   }
   // Glazed loggias on the long, south-facing elevations and sheltered
   // residential entrances on the other side. Floor lines match the atlas.
   if(fit ? fit.front<0 && fit.width>=15 && (i===0||i===2) : d>23&&Math.abs(cos(a))>.73){
    const units=max(1,round(d/22)),width=d/units
    for(let col=0;col<units;col++){
     let mid=(col+.5)*width
     if(fit ? i!==fit.entry : cos(a)<0){
      const half=min(3.9,width*.24),l=mid-half,r=mid+half
      for(const edge of [l,r]){
       quad(M,pnt(edge,4.18,0),pnt(edge,4.18,.58),pnt(edge,H,.58),pnt(edge,H,0),0x9d998c,plain,.83)
      }
      for(let k=1;k<floors;k+=6){
       const n=min(6,floors-k),y=1.1+3.08*k
       quad(M,pnt(r,y,.58),pnt(l,y,.58),pnt(l,y+3.08*n,.58),pnt(r,y+3.08*n,.58),0xd8e3e3,uv(0,2,640,160*n),.87)
      }
      for(let k=1;k<floors;k++)band(l,r,1.1+k*3.08,.23,.61,0xf4efe3)
      if(fit||detailed(id)){
       for(let k=1;k<floors;k++){
        const y=1.1+k*3.08
        band(l,r,y+1.03,.061,.619,0xe5e1d6)
        for(let j=1;j<4;j++){const t=l+(r-l)*j/4;band(t-.024,t+.024,y+.23,2.82,.619,0xc3bdb2)}
       }
      }
      ledge(l,r,H,.62,0xcab9a2)
     }else if(!street){
      if(fit||detailed(id))pilotDoor(x,z,a,mid)
      band(mid-1.92,mid+1.92,.01,3.18,.13,0x796c5c)
      band(mid-1.41,mid+1.41,.03,2.74,.17,0x233844)
      for(const dx of [-1.15,0,1.15])band(mid+dx-.05,mid+dx+.05,.03,2.74,.19,0xc7b497)
      ledge(mid-2.3,mid+2.3,3.33,1.21,0xd7c6a6)
      band(mid-2.3,mid+2.3,3.12,.21,1.21,0x776551)
     }
    }
   }
   ledge(0,d,H,.29,0xcab9a2);band(0,d,H-.45,.45,.29,0x867561)
  }else if(street){
   ledge(0,d,H,.26,0xe4d8c7);band(0,d,H-.26,.26,.26,0xc8bca9)
  }
 })
}
