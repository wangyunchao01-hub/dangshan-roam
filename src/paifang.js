// 北关牌楼. Unit metres, local u runs to the viewer's right (north
// on the east elevation), v towards the viewer, looking in from the road.
// Shape and character reference: https://www.sohu.com/a/430709828_825374
// (daytime street view and evening aerial). Relief, reverse and dimensions
// are approximations. No imagery is embedded. Keep the centre bay driveable.
import * as T from 'three'
import {box,move,pole,quad,tex,wall,PI,cos,sin} from './geom.js'
const sides=[-1,1],lines=[-8.8,-4.65,4.65,8.8],depth=2.05
const stone=0xd2d1cd,ivory=0xe8e5de,shade=0x928e88,buff=0xc3c0b8
const ridge=0x373939,bronze=0xb38a50,sand=0xf0dbac
const gold='paifangGold'
export function gatePosts(x,z,angle=0){
 const out=[]
 for(const s of sides)for(const u of lines){
  const h=Math.abs(u)<5?9.25:7.3
  out.push([...move(x,z,angle,s*depth,-u),.60,h])
  out.push([...move(x,z,angle,s*(depth+.82),-u),.55,2.84])
 }
 return out
}

// A single atlas holds the plaque, the relief bands and the stylised floral
// seals representing the partly legible vertical inscriptions.
function carving(g){
 const fill=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const rim=(c,d,x,y,w,h)=>{g.lineWidth=d;g.strokeStyle=c;g.strokeRect(x,y,w,h)}
 const stroke=(c,d)=>{g.lineWidth=d;g.strokeStyle=c;g.stroke()}
 fill('#d0c1a9',0,0,1024,1024)
 for(let i=0;i<2;i++){
  let y=i*198
  fill(i?'#c0b099':'#cabcaa',0,y,1024,198)
  rim('#91826e',6,12,y+12,1000,174)
  rim('#f1e4cd',3,16,y+16,992,167)
  for(let j=0;j<8;j++){
   const x=68+j*127
   g.save();g.translate(x,y+97)
   g.beginPath()
   for(let k=0;k<6;k++){
    g.moveTo(0,0);g.bezierCurveTo(-42,-28,-5,-62,7,-37);g.bezierCurveTo(17,-26,8,-22,5,-28)
    g.rotate(PI/3)
   }
   stroke('#907b60',9);stroke('#eedec0',4)
   g.restore()
  }
  for(let k=0;k<2;k++){
   g.beginPath()
   for(let j=0;j<1020;j+=3)g.lineTo(j+3,y+98+(66+12*sin(PI*j/128))*cos(PI*k+PI/2+PI*j/128))
   stroke('#927e62',10);stroke('#f9ecd6',4)
  }
 }
 fill('#c0bbb3',0,400,768,392)
 rim('#998468',8,12,412,743,368);rim('#ede2ce',5,26,426,716,340)
 g.textBaseline='middle';g.textAlign='center'
 g.font='bold 234px "STKaiti","Kaiti SC","KaiTi","Songti SC","PingFang SC","Microsoft YaHei",serif'
 for(const [text,x] of [['關',250],['北',515]]){
  g.fillStyle='#6f4b22';g.fillText(text,x+3,621,247)
  g.fillStyle='#a7782b';g.fillText(text,x,617,247)
  g.fillStyle='#ffe098';g.fillText(text,x-2,613,247)
 }
 for(let x of [69,665])for(let y of [458,677])rim('#a17a41',5,x,y,36,60)
 for(let j=0;j<7;j++){
  g.save();g.translate(890,439+j*83)
  g.beginPath()
  for(let k=0;k<4;k++){
   g.moveTo(0,0);g.lineTo(-2,-25);g.lineTo(-16,-18);g.lineTo(-17,-30)
   g.moveTo(8,-14);g.bezierCurveTo(11,-42,34,-24,24,-10)
   g.rotate(PI/2)
  }
  stroke('#403326',5);g.restore()
 }
 // Front of the 北關 arch, as seen in the second photograph:
 // https://www.sohu.com/a/659159366_121106991 . The unconfirmed reverse
 // and western gate have no transcribed couplets.
 g.font='bold 43px "STKaiti","Kaiti SC","KaiTi","Songti SC","PingFang SC",serif'
 g.fillStyle='#302621'
 for(const [x,verse] of [[35,'可以賦新詩'],[104,'從來多古意']]){
  for(let k=0;k<5;k++){
   g.save();g.translate(x,829+k*41);g.scale(1.21,.65)
   g.fillText(verse[k],0,0,47)
   g.restore()
  }
 }
 // Undedicated western cartouche. Use a carved rosette, no invented name.
 fill('#c3b298',165,805,584,213)
 rim('#937f67',6,169,811,573,201);rim('#e7d4af',4,176,818,560,187)
 for(const [x,sz] of [[273,.63],[456,1],[639,.63]]){
  g.save();g.translate(x,911);g.scale(sz,sz)
  g.beginPath()
  for(let k=0;k<5;k++){
   g.moveTo(0,0);g.bezierCurveTo(-76,-84,76,-84,0,0)
   g.rotate(2*PI/5)
  }
  stroke('#8a7254',11);stroke('#f3e2c4',6)
  g.beginPath();g.arc(0,0,sz<1?94:79,0,PI*2);stroke('#806750',7);stroke('#fff0cf',3)
  g.restore()
 }
 // White limestone granularity.
 for(let j=0;j<10952;j++)fill(j%2?'#fff8d21e':'#775b311d',(j*371)%1023,(j*431+j*j)%1024,2.7,1.9)
}
export function paifangMaterials(){
 const map=tex(1024,1024,carving,false)
 return {
  paifangStone:new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffbb68,emissiveIntensity:.17,side:T.DoubleSide}),
  paifangGold:new T.MeshLambertMaterial({color:0xe0bb85,emissive:0xff8b26,emissiveIntensity:.04,side:T.DoubleSide})
 }
}
export function paifang(x,z,angle=0){buildGate(x,z,angle,false)}
// A second arch spans the western terminus near Renmin West Road. The
// street-level elevation and lettering there are unverified. Borrow the
// east gate's stonework, span and heights, not its place-name or couplets.
export function westGate(x,z,angle=0){buildGate(x,z,angle,true)}
export function westPosts(x,z,angle=0){return gatePosts(x,z,angle)}
function buildGate(x,z,angle,west){
 const a=angle-PI/2
 const at=(u,v)=>move(x,z,a,u,v)
 const pos=(u,v,h)=>{const [X,Z]=at(u,v);return [X,h,Z]}
 const block=(u,v,h,w,d,t,c,m='build')=>{
  const [X,Z]=at(u,v);box(X,h,Z,w,t,d,c,a,m)
 }
 const rod=(p,q,r,c,m='build',R=r,n=6)=>pole(...pos(...p),...pos(...q),r,c,n,R,m)
 const panel=(s,u,v,y,w,h,uv)=>wall('paifangStone',...at(u,s*v),s<0?a+PI:a,w,y,h,0xffffff,uv)
 const relief=(s,u,v,h,w,t,i)=>panel(s,u,v,h,w,t,[.002,1-(i+1)*198/1024,.998,1-i*198/1024])
 // Low-poly oval bodies for the stone lions and silk lanterns.
 function oval(u,v,h,w,d,t,c,n=8,m='build'){
  const layers=n>6?5:4
  const p=(j,k)=>{
   const y=k*PI/layers-PI/2,b=2*PI*j/n
   return pos(u+w*cos(b)*cos(y),v+d*sin(b)*cos(y),h+t*sin(y))
  }
  for(let j=0;j<n;j++)for(let k=0;k<layers;k++)
   quad(m,p(j,k),p(j,k+1),p(j+1,k+1),p(j+1,k),c,undefined,.78)
 }
 function lantern(u,v,top,r){
  const h=top-r*.93
  for(let i=0;i<12;i++){
   const a=i*PI/6
   for(let j=-2;j<2;j++){
    const q=k=>[u+r*1.012*cos(a)*cos(k*.52),v+r*1.012*sin(a)*cos(k*.52),h+r*.68*sin(k*.52)]
    rod(q(j),q(j+1),.006,0xd5a367,gold)
   }
  }
  rod([u,v,h],[u,v,top+.08],.023,bronze)
  oval(u,v,h,r,r,r*.68,0xd72519,20,'glow')
  for(const t of sides){
   const y=h+t*r*.61
   block(u,v,y,r*.79,r*.79,r*.16,bronze,gold)
  }
  rod([u,v,h-r*.70],[u,v,h-r*1.41],r*.12,0xd7a33b,'glow',r*.16)
 }
 function lion(u,s){
  const v=s*(depth+.84)
  block(u,v,.53,.92,.92,1.08,buff)
  for(let h of [.12,.94,1.08])block(u,v,h,1.03,1.02,.13,stone)
  block(u,v,.25,.98,.98,.08,shade)
  relief(s,u,depth+1.31,.35,.77,.49,1)
  const clay=(x,z,y,w,d,h,c=stone)=>oval(u+x,v+s*z,y,w,d,h,c,w>.24?8:5)
  clay(0,-.16,1.62,.39,.35,.49,buff)
  clay(0,.03,1.91,.34,.3,.44)
  for(const t of sides){
   clay(.23*t,.21,1.55,.12,.14,.41)
   clay(.23*t,.32,1.27,.16,.17,.10,ivory)
   clay(.23*t,-.02,2.54,.135,.12,.16)
   clay(.15*t,.29,2.41,.069,.052,.053,shade)
  }
  clay(0,.08,2.36,.34,.28,.3,stone)
  for(let i=0;i<9;i++){
   const f=2*i*PI/9
   clay(.34*cos(f),-.05,2.33+.33*sin(f),.108,.135,.108,i%2?buff:stone)
  }
  clay(0,.31,2.24,.205,.14,.117,ivory)
  clay(0,.416,2.319,.095,.044,.059,shade)
 }
 // Carved piers with broad footings, stepped stone plinths and capitals.
 for(const s of sides){
  for(const u of lines){
   const inner=Math.abs(u)<5,H=inner?9.15:7.37,v=s*depth
   block(u,v,H/2-.04,.655,.693,H+.08,stone)
   for(const [h,w,t,c]of [[.09,1.08,.23,buff],[.26,1.02,.122,ivory],[.72,.897,.81,buff],[1.18,1,.117,stone],[1.31,.85,.146,ivory],[H-.36,.78,.16,buff],[H-.14,.93,.285,stone]]){
    block(u,v,h,w,w,t,c)
   }
   if(inner){
    if(!west&&s>0){
     const l=u>0?.068:0
     panel(s,u,depth+.35,4.9,.54,3.43,[l,.006,l+.067,.221])
    }else panel(s,u,depth+.35,4.86,.54,3.72,[.789,.002,.947,.61])
   }
   lion(u,s)
   const base=inner?5.81:4.96
   block(u,0,base+.25,.64,depth*2,.54,shade)
   block(u,0,H-.31,.65,depth*2,.57,stone)
  }
 }
 // Stone lintels around all three passages. Real openings between the two
 // relief bands leave the illuminated vine fretwork legible against the sky.
 for(const s of sides)for(const j of [-1,0,1]){
  const c=j*6.725,L=j?3.57:8.73,base=j?4.96:5.81,H=j?7.37:9.15
  const low=j?.75:1.07,high=j?.78:1.12
  const h=base+low,v=s*depth
  for(const [k,y,t]of [[0,base,low],[1,H-high,high]]){
   block(c,v,y+t*.5,L,.532,t,stone)
   relief(s,c,depth+.27,y+.055,L-.105,t-.11,k)
   block(c,v,y+.035,L,.61,.072,ivory)
   block(c,v,y+t-.059,L,.596,.11,buff)
  }
  for(const e of sides)for(let i=0;i<3;i++){
   const d=.44-.1*i
   block(c+e*(L*.5-d*.5),v,base-.085-i*.141,d,.54,.157,i===1?buff:stone)
  }
  const N=j?4:9,dy=H-high-h,r=L/N
  // Open, interlocking foliage, similar to the carved stone frieze.
  for(let i=0;i<N;i++){
   const mid=c-L/2+(i+.5)*r
   for(const e of sides){
    const q=(t,y)=>[mid+e*t*r,v, h+dy*y]
    rod(q(0,.08),q(.37,.61),.073,buff,gold,.099,5)
    rod(q(.37,.61),q(.235,.917),.099,buff,gold,.068,5)
    rod(q(.235,.917),q(.084,.742),.068,buff,gold,.055,5)
    rod(q(.5,.01),q(.398,.239),.055,buff,gold,.088,5)
   }
  }
  block(c,v,H,L+.59,.86,.23,stone)
  block(c,v,H+.128,L+.72,.98,.077,ivory)
  if(j)lantern(c,v,base,.475)
  else if(!west)for(let e of sides)lantern(2.24*e,v,base,.504)
 }
 // Two parallel faces tied by a lower flank roof on each side.
 for(let e of sides){
  const u=e*8.8
  block(u,0,6.36,.62,depth*2,1.14,stone)
  block(u,0,5.34,.62,depth*2,.62,stone)
  for(const side of sides)block(u,side*.84,5.73,.65,.44,.64,buff)
 }
 // Miniature hipped roofs. Pitch, ridge and the narrowing hips all meet
 // at a common ring, with a progressive lift at the four corners.
 function canopy(u,v,h,w,d,height,theta,columns,base){
  const P=(l,b,y)=>[u+l*cos(theta)-b*sin(theta),v+l*sin(theta)+b*cos(theta),y]
  const point=(l,b,y)=>pos(...P(l,b,y))
  const beam=(l,b,y,W,D,H,c,m='build')=>{
   const U=P(l,b,y),[X,Z]=at(U[0],U[1]);box(X,y,Z,W,H,D,c,a+theta,m)
  }
  beam(0,0,h-.14,w*1.65,d*1.51,.296,stone,gold)
  beam(0,0,h-.32,w*1.53,d*1.33,.115,shade)
  const span=w*.65
  for(let k=0;k<columns;k++){
   const l=span*(2*k/(columns-1)-1)
   beam(l,0,(h+base)/2,.245,.47,h-base,stone)
   for(let i=0;i<3;i++)beam(l,0,base+.132+.172*i,.39+.186*i,.55+.18*i,.15,i%2?sand:buff,i===2?gold:'build')
   beam(l,0,h-.31,.168,1.72*d,.153,buff)
   beam(l,0,h-.57,.57,d*1.01,.204,stone)
   beam(l,0,h-.45,.81,d*1.12,.14,buff,gold)
  }
  beam(0,0,h-.62,w*1.38,.385,.104,buff)
  const W=w-.68*d
  const m=12,n=4
  for(const e of sides){
   const q=(k,j,dy=0)=>{
    const r=k*2/m-1,t=j/n
    return [(W+(w-W)*t)*r,e*d*t,h+height*(1-t)**1.65+.28*t**2*r**6+dy]
   }
   const surface=(...p)=>point(...q(...p))
   for(let k=0;k<m;k++){
    for(let j=0;j<n;j++){
     const p=surface(k,j),r=surface(k+1,j),s=surface(k+1,j+1),t=surface(k,j+1)
     const ux=(k+1)*w*.054
     quad('pavilionTile',...(e<0?[p,r,s,t]:[r,p,t,s]),0xf4f4ef,[ux-w*.054,.72-j*.18,ux,.54-j*.18])
    }
    quad('roof',surface(k,n,-.151),surface(k+1,n,-.151),surface(k+1,n),surface(k,n),ridge)
    quad(gold,surface(k,n,-.154),surface(k+1,n,-.154),surface(k+1,n,-.102),surface(k,n,-.102),sand)
   }
   // Ridge tiles, angled hip caps, and corner finials.
   for(const k of [0,m])for(let j=0;j<n;j++){
    rod(P(...q(k,j,.046)),P(...q(k,j+1,.046)),.055,ridge,'roof')
   }
   const end=e*w
   for(let j=0;j<n;j++){
    const tb=(i,k)=>point(e*(W+(w-W)*i/n),k*d*i/n,h+height*(1-i/n)**1.65+.28*(i/n)**2*k**6)
    for(let k=-3;k<3;k++)
     quad('roof',tb(j,k/3),tb(j+1,k/3),tb(j+1,(k+1)/3),tb(j,(k+1)/3),0x424547)
   }
   for(let k=-3;k<3;k++){
    const p=(k,t)=>point(end,d*k/3,h+.28*(k/3)**6+t)
    quad('roof',p(k,0),p(k+1,0),p(k+1,-.16),p(k,-.16),ridge)
   }
   for(let k of sides){
    rod(P(end,d*k,h+.24),P(end*1.012,1.032*d*k,h+.586),.067,ridge,'roof',.013)
   }
   beam(W*.83*e,0,h+height+.05,.235,.244,.29,buff)
   rod(P(W*.83*e,0,h+height+.1),P(W*.83*e,0,h+height+.5),.141,stone,'build',.032)
  }
  beam(0,0,h+height,2*W+.064,.165,.135,ridge,'roof')
 }
 for(let s of sides){
  const v=s*depth
  block(0,v,10.08,3.72,.55,1.82,stone)
  panel(s,0,depth+.283,9.29,3.34,1.61,west?[.161,.006,.732,.213]:[.001,.23,.749,.606])
  for(let e of sides){
   block(1.83*e,v,10.13,.214,.745,1.737,ivory)
   canopy(e*3.99,v,10.61,2.21,1.053,.47,0,3,9.32)
   canopy(e*7.67,v,8.95,2.69,1.145,.52,0,3,7.51)
  }
  if(!west)for(const e of sides){
   for(const [p,h,r]of [[2.8,10.45,1.2],[4.6,10.45,1.3],[6.9,8.77,1.9],[8.7,8.77,1.9]])block(e*p,v,h,.077,.124,r,ivory,gold)
  }
  block(0,v,11.02,4.186,.93,.226,ivory)
  canopy(0,v,12.74,3.085,1.38,.58,0,4,11.1)
 }
 for(let e of sides){
  block(e*8.8,0,7.32,.68,depth*2,.222,stone)
  canopy(e*8.8,0,9.92,2.13,1.11,.47,PI/2,3,7.38)
 }
}
