// Street furniture for community entrances. All layouts stay in the clearance
// envelope used by the district generator. Decoration is schematic.
import * as T from 'three'
import {box,move,panel,quad,tex,wall,PI,hypot,atan2} from './geom.js'

const sides=[-1,1], white=0xffffff, charcoal=0x374143
const styles=[
 // wall height, wall base, column, cap, beam, trim
 [2.05,.54,0xd7c7af,0x51483e,0x714939,0xccaa6a],
 [1.90,.34,0xad826e,0x7f807d,0xd2c6af,0x874e3d],
 [2.12,.66,0xc3c2bc,0x535f63,0xede7da,0x375e74],
 [2.22,.71,0xb55e46,0xeee0c8,0xf1dfbe,0xa0362a]
]
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const rect=(g,c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
const rim=(g,c,d,x,y,w,h)=>{g.strokeStyle=c;g.lineWidth=d;g.strokeRect(x,y,w,h)}

// A single alpha-tested plane per run gives the long railings open sight lines.
// A real masonry plinth, lintel and regularly spaced piers carry the screen.
function wallAtlas(g){
 for(let i=0;i<4;i++){
  g.save();g.translate(0,256*i)
  const fill=(c,...p)=>rect(g,c,...p)
  if(i===1){
   fill('#9c8879',0,0,512,256)
   const hues=['#bc9480','#b48a78','#bf9b85','#b7907a','#b88970']
   for(let r=0;r<16;r++)for(let s=-1;s<=8;s++){
    const x=64*s+(r%2)*32
    fill(hues[(7*r+11*s+r*r+s*s+32)%5],x,r*16,62,14)
    fill('#ead4bd50',x,r*16,62,1.3)
   }
   const fade=g.createLinearGradient(0,0,0,256)
   fade.addColorStop(0,'#49362888');fade.addColorStop(.2,'#49362800');fade.addColorStop(1,'#695c5066')
   fill(fade,0,0,512,256)
  }else{
   const metal=['#403d38','','#45575c','#42585e'][i]
   const n=i===2?24:20
   for(let j=0;j<n;j++){
    const x=(j+.5)*512/n
    fill(metal,x-3.6,8,7.2,243)
    fill('#a6aca3',x-3.4,8,1.5,243)
   }
   for(let h of [8,i===0?63:40,223,243]){
    fill(metal,0,h,512,8);fill('#93988d',0,h,512,1.4)
   }
   if(i===0){
    for(let k=0;k<5;k++){
     g.save();g.translate(51.2+k*102.4,39);g.rotate(PI/4)
     rim(g,'#6a4a31',6,-13,-13,26,26);rim(g,'#d8a358',2,-12,-12,24,24)
     g.restore()
    }
   }
   if(i===3)for(let k=0;k<4;k++){
    fill('#b44e34',k*128,37,128,6)
    fill('#d6b369',k*128,42,128,3)
   }
  }
  g.restore()
 }
}

let board
export function compoundMaterials(){
 const base={side:T.DoubleSide,vertexColors:true}
 board=new T.MeshLambertMaterial({...base,emissive:white,emissiveIntensity:.145})
 return {
  compoundWall:new T.MeshLambertMaterial({...base,map:tex(512,1024,wallAtlas),alphaTest:.38}),
  compoundBoard:board
 }
}

// The map is sized from the actual set of labels. Empty entries get a pattern
// only. A separate strip contains the guardhouse glazing and recessed door.
function boardAtlas(gates){
 const names=new Map()
 for(const [,,,,type,label] of gates){
  const key=type+'|'+(label||'')
  if(!names.has(key))names.set(key,names.size)
 }
 const H=256+128*Math.ceil(names.size/2)
 const map=tex(1024,H,g=>{
  const fill=(c,...p)=>rect(g,c,...p)
  fill('#3e5056',0,0,1024,H)
  for(const [key,i] of names){
   const type=+key[0], name=key.slice(2)
   g.save();g.translate((i%2)*512,256+(i>>1)*128)
   const base=['#56382c','#e4d7b9','#e6e9e6','#912f27'][type]
   const ink=['#ffdf91','#883d2e','#244f65','#ffecb5'][type]
   fill(base,0,0,512,128)
   rim(g,ink,2.5,10,11,492,106)
   for(const x of [19,483])for(const y of [20,98])rim(g,ink,2,x,y,10,10)
   if(name){
    g.textAlign='center';g.textBaseline='middle'
    g.font='bold 75px '+(type===0?'"Kaiti SC","KaiTi",':'')+font
    g.fillStyle=ink;g.fillText(name,256,66,439)
   }else{
    // Five-petal pear blossom with simple fretwork on either side.
    g.save();g.translate(256,64)
    for(let k=0;k<5;k++){
     g.beginPath();g.ellipse(0,-22,11,19,0,0,PI*2)
     g.strokeStyle=ink;g.lineWidth=4;g.stroke();g.rotate(PI*2/5)
    }
    g.restore()
    for(const s of sides){
     g.save();g.translate(256,64);g.scale(s,1)
     fill(ink,54,-2,142,4)
     for(let k=0;k<3;k++)rim(g,ink,3,81+35*k,-17,21,34)
     g.restore()
    }
   }
   g.restore()
  }
  for(let i=0;i<3;i++){
   const x=i*384, d=i===2?256:384
   fill('#354146',x,0,d,256)
   const sky=g.createLinearGradient(0,0,30,253)
   for(const [k,c] of [[0,'#344953'],[.29,'#8aa4ad'],[.66,'#405158'],[1,'#243237']])sky.addColorStop(k,c)
   fill(sky,x+7,6,d-14,244)
   if(i===0){
    fill('#202e32',x,182,d,38);fill('#cfb586',x+5,176,d-10,8)
    fill('#262e33',x+193,116,78,52);fill('#273237',x+228,164,7,16)
    fill('#f1e7ca',x+49,124,57,48)
    for(let k=0;k<5;k++)fill('#7c6c5d',x+55,131+7*k,38,2)
    fill('#f7dca0',x+54,23,172,5)
   }
   g.beginPath();g.moveTo(x+7,138);g.lineTo(x+d-7,40);g.lineTo(x+d-7,81);g.lineTo(x+7,176)
   g.fillStyle='#e9f7ff24';g.fill()
   if(i===2){
    fill('#a5b0af',x+9,165,238,80);fill('#3d5053',x+15,172,226,67)
    fill('#c6c2a5',x+31,96,6,41)
   }else{
    for(const t of [9,128,256,370])fill('#d2d7cd',x+t,5,6,246)
    fill('#d2d7cd',x+6,65,d-12,5)
   }
  }
 },false)
 board.map=board.emissiveMap=map;board.needsUpdate=true
 const uv=(x,y,w,h)=>[(x+3)/1024,1-(y+h-3)/H,(x+w-3)/1024,1-(y+3)/H]
 return {
  window:uv(0,0,384,256),glass:uv(384,0,384,256),door:uv(768,0,256,256),
  sign(type,label){
   const i=names.get(type+'|'+(label||''))
   return uv((i%2)*512,256+(i>>1)*128,512,128)
  }
 }
}

function boundary([x,z,u,v,type]){
 const d=hypot(u-x,v-z),a=atan2(v-z,u-x),cx=(x+u)/2,cz=(z+v)/2
 const [h,base,stone,cap]=styles[type]
 const n=Math.max(1,Math.round(d/[4.8,5.4,5.2,4.5][type]))
 const top=h-.19
 box(cx,(base-.06)/2,cz,d,base+.06,.3,stone,a,'build')
 box(cx,base-.04,cz,d,.085,.36,cap,a,'build')
 box(cx,top+.037,cz,d,.08,type===1?.34:.12,cap,a,'build')
 const uv=[0,1-(type+1)*.25+.009,n,1-type*.25-.009]
 if(type===1){
  for(const s of sides)panel('compoundWall',...move(x,z,a,0,s*.123),...move(u,v,a,0,s*.123),base-.01,top-base+.02,white,uv,.76)
 }else panel('compoundWall',x,z,u,v,base-.01,top-base+.02,white,uv,.8)
 for(let j=0;j<=n;j++){
  const [p,q]=move(x,z,a,.22+(d-.44)*j/n)
  box(p,(h-.12)/2,q,.37,h-.06,.38,stone,a,'build')
  box(p,h-.054,q,.44,.108,.44,cap,a,'build')
 }
}

function entrance([x,z,a,w,type,label,side],atlas){
 const [, , stone,cap,beam,trim]=styles[type]
 const half=w/2, post=half+.37, across=a+PI/2
 const at=(t,f)=>move(x,z,a,t,f)
 const block=(t,f,y,depth,width,height,color,material='build')=>{
  const [p,q]=at(t,f)
  box(p,y,q,depth,height,width,color,a,material)
 }
 const face=(t,f,angle,width,bottom,height,uv)=>{
  wall('compoundBoard',...at(t,f),angle,width,bottom,height,white,uv)
 }
 const variant=(Math.floor(Math.abs(x*13+z*7))%3)
 const old=type===1, roof=type===0 && variant!==1
 const span=!old || !!label
 const clear=[3.68,3.55,3.72,3.75][type]
 const pillar=span?clear:2.63
 for(const s of sides){
  const f=s*post
  block(0,f,pillar/2,.79,.62,pillar,stone)
  block(0,f,.22,.85,.72,.57,cap)
  block(0,f,.55,.84,.68,.10,old?beam:trim)
  block(0,f,pillar-.11,.85,.72,.22,cap)
  if(old&&!span){
   block(0,f,pillar+.16,.32,.32,.32,0xffecb8,'glow')
   block(0,f,pillar+.35,.39,.39,.065,charcoal,'detail')
  }else{
   block(-.417,f,pillar*.58,.06,.32,1.06,trim,'detail')
   block(-.453,f,pillar*.58,.023,.17,.81,0xffeab0,'glow')
   for(const k of [-1,1])block(-.47,f,pillar*.58+k*.26,.033,.24,.039,cap,'detail')
  }
 }
 if(span){
  const height=old?.30:.60
  block(0,0,clear+height/2,old?.48:1.23,w+1.47,height,beam)
  if(!old){
   block(0,0,clear+.038,1.41,w+1.54,.076,trim)
   block(0,0,clear+.655,1.73,w+1.87,.12,cap)
   if(roof){
    // Low two-sided roof with a ridge cap, shadowed eaves and bronze fascia.
    const pt=(t,f,y)=>{const [p,q]=at(t,f);return [p,y,q]}
    const L=half+.96
    for(const s of sides){
     quad('roof',pt(s*.98,-L,4.39),pt(s*.98,L,4.39),
      pt(0,L-.24,4.70),pt(0,-L+.24,4.70),0x475053)
     quad('roof',pt(-.98,s*L,4.39),pt(.98,s*L,4.39),
      pt(0,s*(L-.24),4.7),pt(0,s*(L-.24),4.7),0x3d464a)
     block(s*.926,0,4.36,.108,w+1.92,.089,charcoal)
    }
    block(0,0,4.721,.18,w+1.63,.149,0x313d3e)
   }else{
    block(0,0,clear+.767,1.54,w+1.59,.112,beam)
    for(const s of sides)block(-.64,s*post,clear+.34,.103,.54,.44,trim,'detail')
   }
  }
  const size=old?.274:.463
  const width=Math.min(w-.16,size*Math.max(4.35,(label||'').length*1.05))
  for(const s of sides){
   face(s*(old?.251:.633),0,across+(s>0?PI:0),width,clear+(old?.015:.101),size,atlas.sign(type,label))
  }
 }

 // The open boom stays on the gatepost side of the lane even at its tip.
 const arm=side||1, f=arm*post
 block(-.705,f,.56,.365,.43,1.20,0xe7e3d7,'detail')
 block(-.707,f,1.129,.39,.45,.175,charcoal,'detail')
 block(-.894,f,.76,.024,.32,.37,0x243339,'detail')
 block(-.913,f,.8,.011,.22,.07,0x71df9a,'glow')
 const length=Math.min(2.395,w*.48)
 for(let k=0;k<7;k++){
  const y=1.11+k*length/7
  block(-.698,f-arm*.263,y+length/14,.12,.074,length/7,k%2?0xc6402d:0xf5f1e4,'detail')
 }
 block(-.698,f-arm*.22,1.117,.205,.162,.17,0xf0a32a,'detail')
 if(!side)return

 // The kiosk, including its roof and doorstep, fits inside the reserved plot.
 const mid=side*(half+2.5)
 block(1.79,mid,.14,3.11,2.49,.38,cap)
 block(1.81,mid,1.52,2.82,2.35,2.44,old?0xdfd3c2:beam)
 block(1.81,mid,.907,2.95,2.48,.102,trim)
 block(1.79,mid,2.755,3.22,2.8,.18,cap)
 block(1.79,mid,2.883,3.06,2.62,.076,trim)
 face(.384,mid,across,2.07,.956,1.42,atlas.window)
 face(3.235,mid,across+PI,1.98,.956,1.42,atlas.glass)
 face(1.81,mid+side*1.19,a+(side<0?PI:0),2.41,.956,1.42,atlas.glass)
 const towardsLane=a+(side>0?PI:0)
 face(1.29,mid-side*1.19,towardsLane,1.48,.956,1.42,atlas.window)
 face(2.61,mid-side*1.19,towardsLane,.91,.326,2.05,atlas.door)
 block(.318,mid,2.461,.35,2.34,.106,trim,'detail')
 block(.275,mid,2.392,.089,1.43,.033,0xffedbc,'glow')
}

export function buildCompounds(data){
 // An observed road opening needs no invented barrier or gatehouse.
 const built=data.gates.filter((_,i)=>data.built?.[i]===true)
 const atlas=boardAtlas(built)
 for(const segment of data.walls)boundary(segment)
 for(const gate of built)entrance(gate,atlas)
}
