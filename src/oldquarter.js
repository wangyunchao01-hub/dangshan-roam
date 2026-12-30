// 砀山古城商业街。参考 https://www.sohu.com/a/659159366_121106991
// 白墙、花窗、灰瓦、廊柱与夜景勾檐是街区意象，开间和店面未实测。
// No photo textures, shop names or reuse of the game's random sequence.
import * as T from 'three'
import {tex,move,quad,wall,box,cos,sin,PI} from './geom.js'

const tile=0x454a4b, timber=0x5c3326, stone=0x9a968b, warm=0xffc473
const atlasUV=k=>[(k%2)*.5+.002,.75-Math.floor(k/2)*.25+.002,(k%2)*.5+.498,1-Math.floor(k/2)*.25-.002]

// Each 512 x 256 patch is a complete bay. At night only glass emits.
function shutters(g,lit){
 const paint=(x,y,w,h,c,e='#000')=>{g.fillStyle=lit?e:c;g.fillRect(x,y,w,h)}
 const rim=(x,y,w,h,col,width=4)=>{
  g.strokeStyle=lit?'#000':col;g.lineWidth=width;g.strokeRect(x,y,w,h)
 }
 for(let id=0;id<8;id++){
  g.save();g.translate((id%2)*512,Math.floor(id/2)*256)
  const base=['#4b251b','#38251e','#603426','#2b3033','#512920','#624027'][id%6]
  const edge=id%2?'#a27c52':'#ad683d'
  if(id>=6){
   // Openwork parapets and short eave brackets.
   paint(0,16,512,25,base);paint(0,199,512,18,base)
   paint(0,16,512,4,edge);paint(0,199,512,4,edge)
   for(let i=0;i<8;i++){
    const x=i*64
    if(id===6){
     rim(x+6,57,52,127,base,9);rim(x+15,87,34,65,edge)
     paint(x+29,43,6,43,base);paint(x+29,145,6,58,base)
    }else{
     paint(x+6,43,9,158,base);paint(x+38,43,9,158,base)
     paint(x,80,64,10,base);paint(x,158,64,10,base)
    }
   }
   for(let x of [0,248,494]){paint(x,5,18,246,base);paint(x,5,4,242,edge)}
   g.restore();continue
  }
  paint(0,0,512,256,base)
  const cols=[6,4,5,6,4,5][id],span=488/cols
  for(let j=0;j<cols;j++){
   const x=12+j*span,w=span-5,bottom=id<2?184:237
   const c=lit?['#ffc573','#d9a05a','#5e5049','#ffcc82','#b87845','#ffdea8'][id]:'#294048'
   const glass=g.createLinearGradient(0,14,0,bottom)
   glass.addColorStop(0,lit?'#29160f':'#232f32');glass.addColorStop(.42,lit?c:'#637477')
   glass.addColorStop(1,lit?c:'#262a28')
   g.fillStyle=glass;g.fillRect(x,16,w,bottom-16)
   rim(x,16,w,bottom-16,base,6)
   for(let h of [21,58,69,bottom-9])paint(x,h,w,5,base)
   for(let k=1;k<=3;k++)paint(x+k*w/4-2,20,4,id===1?39:bottom-27,base)
   if(id!==1)for(let h=96;h<bottom-21;h+=id%2?50:35)paint(x,h,w,3,base)
   rim(x+6,28,w-12,26,edge,3)
   if(id<2){
    rim(x+2,193,w-4,53,edge,3)
    paint(x+9,201,w-18,37,'#694130')
    if(j===cols/2-1||j===cols/2)rim(x+(j<cols/2?w-12:3),133,9,50,'#efbe6a',4)
   }
  }
  paint(0,5,512,3,edge);paint(0,248,512,3,edge)
  g.restore()
 }
}
function clay(g){
 for(let x=0;x<256;x+=16)for(let y=0;y<256;y+=32){
  let grad=g.createLinearGradient(x,0,x+16,0)
  grad.addColorStop(0,'#282d31');grad.addColorStop(.23,'#515558')
  grad.addColorStop(.55,'#444a4d');grad.addColorStop(.85,'#737878');grad.addColorStop(1,'#35393b')
  g.fillStyle=grad;g.fillRect(x,y,16,32)
  g.fillStyle='#23262b';g.fillRect(x,y,16,2)
  g.fillStyle='#838485';g.fillRect(x,y+2,16,1)
 }
}
export function quarterMaterials(){
 return {
  qWindows:new T.MeshLambertMaterial({map:tex(1024,1024,g=>shutters(g,false),false),
   emissiveMap:tex(1024,1024,g=>shutters(g,true),false),emissive:0xffffff,emissiveIntensity:.09,
   vertexColors:true,side:T.DoubleSide,alphaTest:.47}),
  qTiles:new T.MeshLambertMaterial({map:tex(256,256,clay),vertexColors:true,side:T.DoubleSide}),
  qLight:new T.MeshLambertMaterial({color:0xffffff,emissive:0xff9c3d,emissiveIntensity:.11,vertexColors:true,side:T.DoubleSide})
 }
}
export function quarter(x,z,w,d,a,floors,i){
 const seed=Number.isFinite(i)?Math.abs(Math.floor(i)):Math.abs(Math.round(13*x+7*z))
 const U=w/2,V=d/2,H=floors*3.4+1.1,half=V-.87
 const wallColor=[0xf3eee2,0xe8dfca,0xf9f5ea,0xeadac4,0xe7e3d7][seed%5]
 const wood=[0x6d3929,0x633c2f,0x934630,0x54332a][seed%4]
 const dark=seed%5===1,stepped=seed%3!==0,rails=seed%4!==2
 const n=Math.max(4,Math.min(9,Math.round(w/4.35))),span=(w-.86)/n
 const loc=(u,v)=>move(x,z,a,u,v)
 const at=(u,v,y)=>{let [X,Z]=loc(u,v);return[X,y,Z]}
 function beam(u,v,y,W,D,h,col,mat='build'){
  const [X,Z]=loc(u,v);box(X,y,Z,W,h,D,col,a,mat)
 }
 function panel(u,v,y,w,h,uv,dir=0){
  wall('qWindows',...loc(u,v),a+dir,w,y,h,0xffffff,atlasUV(uv))
 }
 beam(0,0,.144,w,d,.44,stone)
 beam(0,0,(H+.26)/2,w-.16,2*half,H-.26,dark?wood:wallColor)
 beam(0,0,.45,w-.12,d-1.48,.24,0x7f776a)
 beam(0,0,H-.13,w,d-.34,.26,timber)
 const rise=Math.min(2.36,d*.195)
 beam(0,0,H+rise+.16,w+.19,.32,.31,tile,'roof')
 // The tiled roof has a steeper upper pitch and curled free ends.
 const X=U+(stepped?-.12:.55),E=V+.57
 const steps=[-X,-X+1.15,-X+2.8,X-2.8,X-1.15,X]
 const lift=[.48,.13,0,0,.13,.48]
 for(const s of [-1,1]){
  const rev=s>0?0:PI
  const sheet=(u0,v0,h0,u1,v1,h1,u2,v2,h2,u3,v3,h3,col,material='roof',uv)=>
   quad(material,at(u0,v0*s,h0),at(u1,v1*s,h1),at(u2,v2*s,h2),at(u3,v3*s,h3),col,uv)
  for(let j=0;j<5;j++){
   let l=steps[j],r=steps[j+1],b=stepped?0:lift[j],e=stepped?0:lift[j+1]
   for(let [f,k]of [[1,.68],[.68,.32],[.32,0]]){
    const h=(t,y)=>H+.06+rise*(1-t)**1.55+t*y
    sheet(l,f*E,h(f,b),r,f*E,h(f,e),r,k*E,h(k,e),l,k*E,h(k,b),0xffffff,'qTiles',[l/2.59,-f*E/2.3,r/2.59,-k*E/2.3])
   }
   sheet(l,E,H-.19+b,r,E,H-.19+e,r,E,H+.06+e,l,E,H+.06+b,tile)
   sheet(l,E+.013,H-.16+b,r,E+.013,H-.16+e,r,E+.013,H-.092+e,l,E+.013,H-.092+b,warm,'qLight')
   sheet(l,E,H-.19+b,r,E,H-.19+e,r,half,H-.19,l,half,H-.19,timber)
  }
  // Full-width shop colonnade, projecting gallery, thin tiled canopy.
  const out=V+.46
  beam(0,s*(V-.24),3.84,w,1.4,.23,timber)
  sheet(-U,out,3.96,U,out,3.96,U,half,4.37,-U,half,4.37,0xffffff,'qTiles',[-U/2.4,0,U/2.4,.6])
  beam(0,s*(out+.012),3.87,w,.05,.055,warm,'qLight')
  for(let k=0;k<=n;k++){
   const u=(k-n/2)*span
   beam(u,s*(V-.15),2.03,.24,.26,3.4,wood)
   beam(u,s*(V-.15),.53,.38,.38,.47,0x77716b,'detail')
   if(s>0)beam(u,s*(V-.15),3.55,.7,.49,.22,timber,'detail')
  }
  for(let k=0;k<n;k++){
   let u=(k+.5-n/2)*span
   panel(u,s*(half+.023),.42,span-.18,3.18,(k+seed)%2,rev)
   for(let j=1;j<floors;j++){
    let y=4.68+(j-1)*3.4
    panel(u,s*(half+.045),y,span*(dark?.91:.76),2.34,2+(seed+k+j)%4,rev)
    if(j===1&&rails)panel(u,s*(V+.06),4.26,span+.015,.91,6+seed%2,rev)
   }
  }
  if(rails)beam(0,s*(V-.35),4.23,w-.48,1.07,.22,wood)
  if(floors>2)beam(0,s*half,7.55,w-.2,.57,.23,timber)
  // Small paper lanterns hang in pairs, never project into the carriageway.
  if(s>0||seed%3===2)for(const side of [-1,1]){
   const u=side*span*(n%2===0?.61:1.04),v=s*(V+.16)
   beam(u,v,3.51,.046,.046,.39,timber,'detail')
   beam(u,v,3.36,.29,.29,.105,0xe8af48,'detail')
   beam(u,v,2.51,.07,.07,.32,0xbe3920,'detail')
   const turn=(k,h,r)=>at(u+cos(k*PI/3)*r,v+sin(k*PI/3)*r,h)
   for(let k=0;k<6;k++)for(let [y,r,h,q] of [[2.63,.11,2.79,.31],[2.79,.31,3.16,.31],[3.16,.31,3.32,.11]]){
    quad('qLight',turn(k,y,r),turn(k+1,y,r),turn(k+1,h,q),turn(k,h,q),k%2?0xe14a23:0xbb301c)
   }
  }
  // End walls close the roof and carry a varying stepped firewall silhouette.
  let end=s*(U-.03)
  for(let j=1;j<floors;j++)for(let k of [-1,1])
   panel(end,k*d*.21,4.86+(j-1)*3.4,d*.24,1.83,3,-s*PI/2)
  if(stepped){
   const depth=d+.53
   for(let [v,y,h]of [[depth,H-.16,.84],[depth*.68,H+.64,.83],[depth*.36,H+1.41,rise-1.03]]){
    beam(end,0,y+h/2,.28,v,h,wallColor)
    beam(end,0,y+h,.49,v+.31,.19,tile,'roof')
   }
  }else{
   for(let k of [-1,1])for(let [f,g]of [[0,.32],[.32,.68],[.68,1]]){
    let height=t=>H+.055+rise*(1-t)**1.55
    quad('build',at(end,k*f*E,H-.19),at(end,k*g*E,H-.19),at(end,k*g*E,height(g)),at(end,k*f*E,height(f)),wallColor)
   }
  }
 }
}
