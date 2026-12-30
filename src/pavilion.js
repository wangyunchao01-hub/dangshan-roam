// 梨王阁, on the west side of 芒砀北路. Coordinates refer to the centre
// of the full 34.8 x 25.6 m site, including the steps to the east.
// Reference views: https://www.sohu.com/a/430709828_825374 (day)
// and https://www.sohu.com/a/659159366_121106991 (aerial and night).
// The three tiers are visible. Angles, detail and dimensions are estimated.
import * as T from 'three'
import {box,pole,wall,quad,poly,move,tex,cos,sin,PI} from './geom.js'

const stone=0xc9c3b7,trim=0xebe4d3,masonry=0x918c82
const timber=0x78412b,dark=0x49281e,red=0x8c4b32,tile=0x384047
const brass=0xb3874f,white=0xffffff
const step=PI/4,C=cos(step/2),S=sin(step/2)

// Plaque, lattice doors and open balustrades. No photographic textures.
function panels(g){
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 function frame(c,x,y,w,h,d){
  g.strokeStyle=c;g.lineWidth=d;g.strokeRect(x,y,w,h)
 }
 rect('#351d15',0,0,1024,256)
 frame('#c18e44',14,14,996,228,7)
 frame('#9a6e38',26,26,972,204,3)
 for(let x of [35,933])for(let y of [35,165])frame('#c3a064',x,y,54,54,4)
 g.font='bold 196px "STKaiti","KaiTi","PingFang SC","Microsoft YaHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<3;i++){
  g.fillStyle='#5a3718';g.fillText('梨王阁'[i],263+i*252,144)
  g.fillStyle='#ffde89';g.fillText('梨王阁'[i],260+i*252,137)
 }
 g.save();g.translate(0,256)
 rect('#42231d',0,0,1024,512)
 for(let i=0;i<8;i++){
  const x=i*128
  rect(i%3===0?'#604131':'#79503b',x+4,0,120,512)
  rect('#2e3032',x+14,16,100,338)
  for(let j=0;j<5;j++)rect('#956147',x+20+j*21,18,5,333)
  for(let y of [33,54,282,303,324])rect('#8c6149',x+14,y,100,5)
  for(let k=0;k<4;k++)frame('#c08256',x+22+k*21,284,21,19,2)
  rect('#533024',x+14,366,100,124)
  frame('#a27652',x+21,373,86,110,4)
  rect('#804c33',x+28,381,72,93)
  if(i===3||i===4)frame('#e2b05f',x+(i===3?86:18),310,23,34,5)
 }
 g.restore()
 for(let i=0;i<2;i++){
  const x=i*512,light=i?'#ad7147':'#ebe3d2',shade=i?'#693421':'#aca491'
  rect(shade,x,794,512,27);rect(light,x,794,512,7)
  rect(shade,x,957,512,29);rect(light,x,957,512,6)
  for(let k=0;k<4;k++){
   const X=x+128*k
   rect(shade,X+58,802,19,162);rect(light,X+58,802,6,162)
   frame(shade,X+23,847,88,66,12)
   if(i)frame(light,X+43,862,47,35,6)
   else rect(light,X+15,842,104,14)
  }
 }
}
function clay(g){
 for(let j=0;j<8;j++)for(let i=0;i<8;i++){
  const x=i*32,y=j*32
  const grad=g.createLinearGradient(x,y,x+32,y),v=35+(i*13+j*19)%10
  grad.addColorStop(0,'#31353b');grad.addColorStop(.29,'#72777c')
  grad.addColorStop(.54,'#42464d');grad.addColorStop(1,'rgb('+v+','+(v+6)+','+(v+11)+')')
  g.fillStyle=grad;g.fillRect(x,y,32,32)
  g.fillStyle='#27272c';g.fillRect(x,y,32,2)
 }
}
export function pavilionMaterials(){
 const map=tex(1024,1024,panels,false)
 return {
  pavilionWood:new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.09,side:T.DoubleSide,alphaTest:.44}),
  pavilionTile:new T.MeshLambertMaterial({map:tex(256,256,clay),side:T.DoubleSide}),
  pavilionLight:new T.MeshLambertMaterial({color:0x9c7239,emissive:0xff9d38,emissiveIntensity:.03,side:T.DoubleSide})
 }
}

export function pavilion(x,z,yaw=0){
 const [cx,cz]=move(x,z,yaw,-3.3),deck=3.22
 const light='pavilionLight'
 const site=(t,f)=>move(cx,cz,yaw,t,f)
 const post=(pos,y,h,w,c,r=w,mat='build')=>pole(pos[0],y,pos[1],pos[0],y+h,pos[1],w,c,8,r,mat)
 const plaque=[.002,.752,.998,.998],doors=[.002,.252,.998,.746]
 const rock=[.005,.006,.495,.246],rail=[.505,.006,.995,.246]
 function local(angle){
  const at=(t,f)=>move(cx,cz,angle,t,f)
  const beam=(t,f,y,w,d,h,c,mat='build')=>{
   const [X,Z]=at(t,f);box(X,y,Z,w,h,d,c,angle,mat)
  }
  const panel=(t,f,y,w,h,uv)=>wall('pavilionWood',...at(t,f),angle,w,y,h,white,uv)
  return {at,beam,panel}
 }
 const root=local(yaw)
 // Pale masonry plinth with a shallow stepped cap and the run of stone
 // balustrade on three waterside edges. East is open at the stair landing.
 root.beam(0,0,1.4,27.86,25.28,3.02,masonry)
 root.beam(0,0,2.96,28.2,25.6,.48,stone)
 root.beam(0,0,3.16,28.12,25.52,.12,trim)
 for(let k=0;k<4;k++){
  const {beam,panel}=local(yaw+k*PI/2)
  const half=k%2?12.52:13.82,offset=k%2?13.82:12.52
  beam(0,offset+.288,3.035,2*half+.57,.032,.06,brass,light)
  const n=k%2?6:7,w=half/n
  for(let i=-n;i<n;i++){
   if(k===3&&Math.abs(i+.5)<2)continue
   const t=(i+.5)*w
   panel(t,offset,deck,w,1.1,rock)
   if(i%2===0)beam(t,offset+.126,1.48,1.23,.046,1.64,0x524d46)
   for(let s of [-1,1]){
    if(s===1&&!(k===3&&i===-3))continue
    beam(t+s*w/2,offset,deck+.54,.204,.204,1.08,stone)
    beam(t+s*w/2,offset,deck+1.13,.26,.26,.14,trim)
   }
  }
  if(k!==3)beam(0,offset,deck+.955,2*half,.151,.104,trim)
 }
 const count=19,run=6.6/count
 for(let i=0;i<count;i++){
  const t=20.7-(i+.5)*run,h=deck*(i+1)/count
  root.beam(t,0,h/2,run,8.4,h,i%2?stone:0xd3cdc1)
  if(i%3===0)for(let side of [-1,1])root.beam(t,side*4,h+.5,.22,.21,1,trim)
 }
 for(let side of [-1,1]){
  const A=site(20.5,side*4),B=site(14.1,side*4)
  pole(A[0],1.13,A[1],B[0],deck+1,B[1],.095,trim,6)
 }

 // Each roof is an octagonal annulus. Across a face the corner lift grows
 // much faster than the centre sweep. The corners of adjacent faces coincide.
 function eaves(level,inner,outer,y,rise,lift){
  const N=8,M=level===2?6:4
  for(let k=0;k<8;k++){
   const {at}=local(yaw+k*step)
   function pt(j,b,dy=0,dr=0){
    const t=j*2/N-1,s=b/M,w=s*s*Math.pow(Math.abs(t),3.8)
    const r=inner+(outer-inner)*s+.28*w+dr
    const Y=y+rise*(1-s)**1.83+lift*w+dy
    const [X,Z]=at(t*r*S,r*C)
    return [X,Y,Z]
   }
   for(let j=0;j<N;j++){
    for(let b=0;b<M;b++){
     const U=outer*.38/N
     quad('pavilionTile',pt(j,b+1),pt(j+1,b+1),pt(j+1,b),pt(j,b),white,
      [j*U,(M-1-b)*.38,(j+1)*U,(M-b)*.38])
    }
    quad('roof',pt(j,M,-.29),pt(j+1,M,-.29),pt(j+1,M,.04),pt(j,M,.04),dark)
    quad(light,pt(j,M,-.114,.019),pt(j+1,M,-.114,.019),pt(j+1,M,-.031,.019),pt(j,M,-.031,.019),brass)
   }
   // Faceted raised hips and the narrow warm strip visible after sunset.
   for(let b=0;b<M;b++){
    const end=b===M-1?.42:.16
    for(let s of [-1,1]){
     const edge=s>0?N:0,off=edge-s*.22
     quad('roof',pt(off,b),pt(off,b+1),pt(edge,b+1,end),pt(edge,b,.16),tile)
     quad(light,pt(edge,b,.174),pt(edge,b+1,end+.014),pt(edge-s*.069,b+1,end-.008),pt(edge-s*.069,b,.145),brass)
    }
   }
   const [X,Y,Z]=pt(0,M)
   post([X,Z],Y-.09,.63,.138,tile,.028,'roof')
  }
 }
 const tiers=[
  // floor, core radius, outer column radius, eave radius and level, ridge rise, corner lift
  [deck,6.55,8.12,10.04,8.93,1.92,1.04],
  [10.92,5.51,6.83,8.24,15.53,1.88,.96],
  [17.48,4.53,5.02,6.84,21.45,4.62,1.16]
 ]
 for(let lev=0;lev<3;lev++){
  const [base,core,R,outer,Y,rise,lift]=tiers[lev]
  const path=[]
  for(let k=0;k<8;k++){
   const {at,beam,panel}=local(yaw+k*step)
   const column=at(-R*S,R*C),w=2*R*S
   path.push(at(-(R+.2)*S,(R+.2)*C))
   panel(0,core*C,base+.07,core*2*S+.015,Y-base-.32,doors)
   beam(0,core*C,Y-.4,core*S*2+.06,.245,.53,dark)
   post(column,base,.32,.282,lev?red:stone,.246)
   post(column,base+.27,Y-base-.39,.192,timber,.167)
   beam(0,R*C,Y-.36,w+.18,.37,.37,red)
   beam(0,R*C+.2,Y-.37,w,.045,.048,brass)
   beam(-R*S,R*C,Y-.14,.69,1.03,.23,dark)
   beam(-R*S,R*C,Y+.025,1.18,.66,.17,timber)
   if(lev){
    beam(0,(R+.14)*C,base-.039,w+.27,.32,.19,red)
    for(let j=-1;j<=1;j++)panel(j*w/3,(R+.19)*C,base,w/3+.01,.98,rail)
    beam(0,(R+.19)*C,base+.87,w+.16,.114,.103,timber)
   }
   if(k===6&&!lev){
    beam(0,R*C+.14,Y-.81,4.34,.28,1.26,brass)
    panel(0,R*C+.3,Y-1.385,4.19,1.15,plaque)
   }
  }
  poly('roof',[path],base+.017,lev?red:0xb3ab9d)
  eaves(lev,lev===2?.12:tiers[lev+1][2]-.09,outer,Y,rise,lift)
 }
 // Tapered dark finial, with two small gilded collars.
 const peak=site(0,0)
 for(const [y,h,r,r2,c] of [[25.93,.43,.57,.24,tile],[26.35,.27,.31,.23,brass],
  [26.61,.48,.24,.133,tile],[27.08,.18,.215,.18,brass],[27.24,.76,.124,.012,tile]]){
  post(peak,y,h,r,c,r2,'roof')
 }
}
