// 香港商城 spans the block south of 人民西路. Footprint 363 is only the
// narrow frontage along 民主西街. The portal bay, colours and glazing are
// illustrative. No tenant is assigned to a particular window.
import * as T from 'three'
import {tex,move,wall,poly,eachLine,box,PI,cos} from './geom.js'

const ivory=0xe3dbca,stone=0xc7b9a5,bronze=0x725346,steel=0x39464a,cream=0xffedbd
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const shops=[
 ['服 饰','#463a38','#ffead4'],['日用百货','#a2382b','#fff1cd'],
 ['童 装','#287873','#fff6d8'],['鞋 包','#66372e','#f2c78b'],
 ['家 纺','#875054','#faf1dd'],['男 装','#263b49','#f8eee0']
]
const uv=(x,y,w,h)=>[(x+2)/1024,1-(y+h-2)/1024,(x+w-2)/1024,1-(y+2)/1024]

// One atlas for the fascia, shop signs, display windows and upper-storey glass.
function paint(g){
 const rect=(c,x,y,w,h)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 g.textAlign='center';g.textBaseline='middle'
 rect('#f0e4c9',0,0,1024,208)
 for(let y=6;y<208;y+=9)rect('#d8c9ae',0,y,1024,1.4)
 g.font='bold 165px "STKaiti","KaiTi",'+font
 Array.from('香港商城').forEach((letter,i)=>{
  const x=140+i*212
  g.fillStyle='#94735c';g.fillText(letter,x+3,114)
  g.fillStyle='#ad221e';g.fillText(letter,x,107)
 })
 rect('#952c24',912,18,91,172)
 g.font='bold 65px '+font;g.fillStyle='#fff0c7'
 g.fillText('南',957,67);g.fillText('门',957,144)
 shops.forEach(([label,bg,fg],i)=>{
  const x=i%2*512,y=208+Math.floor(i/2)*104
  rect(bg,x,y,512,104)
  g.fillStyle=fg;g.font='bold 72px '+font
  g.fillText(label,x+256,y+55,358)
  for(let k of [25,446])rect(fg,x+k,y+51,41,2)
 })
 const goods=['#d7b76b','#f3dabb','#52878c','#b96056','#ddcbb9','#586076']
 for(let i=0;i<4;i++){
  g.save();g.translate(i*256,520)
  rect('#423a35',0,0,256,256)
  rect('#ffdf9d',11,14,234,5)
  if(i%2===0){
   // A rail and three garments behind each clothing-shop window.
   rect('#bd9976',0,54,256,4)
   for(let k=0;k<3;k++){
    g.save();g.translate(47+81*k,66)
    rect('#ddbf95',-1,-12,2,23)
    g.fillStyle=goods[k+i]
    g.beginPath();g.moveTo(-11,8);g.lineTo(-34,19);g.lineTo(-40,52)
    g.lineTo(-24,54);g.lineTo(-22,115);g.lineTo(22,115)
    g.lineTo(24,54);g.lineTo(40,52);g.lineTo(34,19);g.lineTo(11,8)
    g.quadraticCurveTo(0,26,-11,8);g.fill()
    rect('#ffffff36',-20,41,3,69);g.restore()
   }
   rect('#a26442',0,220,256,36)
  }else{
   // Racks of small boxed merchandise or folded cloth.
   for(let j=0;j<4;j++){
    const y=78+j*50
    rect('#dfb985',0,y,256,4)
    for(let k=0;k<6;k++){
     const h=18+(i*37+j*13+k*7)%19
     rect(goods[(j+2*k+i)%6],8+41*k,y-h,34,h)
     rect('#f6e7c1aa',10+41*k,y-8,17,4)
    }
   }
  }
  rect('#5f838c48',0,0,256,256)
  g.beginPath();g.moveTo(94,0);g.lineTo(142,0);g.lineTo(56,256);g.lineTo(8,256)
  g.fillStyle='#e4fcff26';g.fill()
  g.translate(0,256)
  if(i===3){
   rect('#757d7a',0,0,256,248)
   for(let y=4;y<248;y+=11){
    rect('#9eaaa3',0,y,256,2);rect('#646a68',0,y+3,256,2)
   }
   g.restore()
   continue
  }
  const sky=g.createLinearGradient(0,0,0,248)
  sky.addColorStop(0,'#90a7ae');sky.addColorStop(.58,'#597484');sky.addColorStop(1,'#38434d')
  rect(sky,0,0,256,248)
  for(let k=0;k<10;k++)rect('#25323b44',k*28,156+(k*19+i*13)%46,28,98)
  if(i!==1){
   const n=[5,0,12,18][i]
   for(let k=0;k<n;k++)rect(k%2?'#f2dac688':'#dbcbbd80',i===2?248-k*8:k*8,0,8,248)
  }
  for(let x of [0,80,169,250])rect('#d1d0c6',x,0,6,248)
  rect('#d1d0c6',0,58,256,6)
  g.restore()
 }
}

export function marketMaterials(){
 const map=tex(1024,1024,paint,false)
 return {marketFront:new T.MeshLambertMaterial({map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.21,side:T.DoubleSide})}
}

export function market(p,floors,id,info){
 const H=3.08*floors+1.1,base=4.06
 poly('roof',[p],H-.21,0x9b9d9a)
 eachLine(p,(x,z,u,v,a,L)=>{
  // Orient each face from left to right as seen from outside. The south
  // frontage is selected by normal rather than the vertex numbering.
  const heading=a+PI,front=L>28&&cos(heading)>.8
  const at=(t,f)=>move((x+u)/2,(z+v)/2,heading,t,f)
  function bar(t,f,y,w,d,h,c,mat='build'){
   const [px,pz]=at(t,f)
   box(px,y,pz,w,h,d,c,heading,mat)
  }
  const sign=(t,f,y,w,h,region)=>wall('marketFront',...at(t,f),heading,w,y,h,0xffffff,region)
  const bays=L>28?14:2,bay=L/bays,gate=bay*2
  wall('build',...at(0,0),heading,L,front?base:-.08,front?H-base:H+.08,ivory,undefined,.81)
  bar(0,-.075,H-.15,L,.16,.3,stone,'roof')
  bar(0,.01,H-.28,L+.04,.38,.13,ivory,'roof')
  bar(0,0,base-.01,L,.39,.19,stone)
  for(let k=0;k<bays;k++){
   const t=bay*(k+.5)-L/2
   if(front&&(k===8||k===9))continue
   for(let floor=1;floor<floors;floor++){
    const y=base+.68+(floor-1)*3.08
    const w=L>28?bay*.64:bay*.39
    const pattern=(k*7+floor*5+id)%3
    if(front)bar(t,.036,y+.86,w+.15,.1,1.88,steel)
    sign(t,.098,y,w,1.72,uv(pattern*256,776,256,248))
    if(front)bar(t,.124,y-.09,w+.33,.35,.12,stone)
    if(front&&(k+floor*3)%5===1){
     bar(t+w*.43,.23,y-.46,.82,.44,.51,0xbcbeb9)
     for(let j=0;j<4;j++)bar(t+w*.43,.456,y-.61+j*.091,.64,.025,.028,0x747d7b)
    }
   }
   if(!front)continue
   // Independent, shallow shopfronts follow the original plot line.
   const kind=[0,4,2,1,3,5,0,3,0,0,2,4,0,1][k]
   const display=[0,1,2,1,3,0][kind]
   bar(t,-.115,2,bay,.18,4.1,steel)
   sign(t,.02,.22,bay-.22,2.54,uv(display*256,520,256,256))
   wall('shopGlass',...at(t,.043),heading,bay*.346,.22,2.28,0xffffff,[.27,.55,.39,.74])
   bar(t,.068,.155,bay,.23,.2,stone)
   for(let off of [-.47,-.173,.173,.47])bar(t+off*bay,.07,1.46,.074,.116,2.72,0xa29987)
   bar(t,.093,1.26,.058,.12,2.13,bronze)
   for(let s of [-1,1])bar(t+s*.122,.17,1.31,.04,.068,.54,cream)
   bar(t,.14,3.42,bay-.04,.36,1.12,bronze)
   sign(t,.337,2.93,bay-.095,.98,uv(kind%2*512,208+Math.floor(kind/2)*104,512,104))
   const depth=k%3===1?1.05:.63
   bar(t,depth/2,2.8,bay-.04,depth,.11,k%3===1?0x854535:0x5e5953)
   bar(t,depth,2.769,bay-.1,.045,.046,cream,'frontGlow')
  }
  if(!front){
   for(let k=0;k<bays;k++){
    const t=bay*(k+.5)-L/2
    if(L>28&&k%3!==1)sign(t,.025,.28,bay-.22,2.8,uv(768,776,256,248))
    else sign(t,.025,.96,bay*.63,1.74,uv(256,776,256,248))
   }
   return
  }
  // Recessed closed doors keep the street entrance consistent with collision.
  const portal=2*bay
  bar(gate,-.56,2.05,portal,.22,4.2,steel)
  wall('shopGlass',...at(gate,-.424),heading,portal,.12,3.8,0xffffff,[0,.05,.87,.239])
  bar(gate,-.27,3.98,portal,.61,.19,steel)
  bar(gate,-.07,.082,portal,1.08,.16,stone)
  for(let j=-3;j<=3;j++)bar(gate+1.23*j,-.379,1.94,.095,.14,3.62,bronze)
  for(let j of [-2,0,2])for(let s of [-1,1])bar(gate+j*1.23+s*.156,-.271,1.32,.052,.076,.87,cream)
  for(let s of [-1,1]){
   const t=gate+s*(bay-.37)
   bar(t,-.041,2.04,.76,1.06,4.16,bronze)
   bar(t,.499,2.06,.54,.05,3.9,stone)
   bar(t-s*.29,.513,2,.041,.061,3.73,cream,'frontGlow')
   bar(t,.164,(H+base)/2,.72,.453,H-base,stone)
  }
  const awning=1.64
  bar(gate,.49,3.83,portal+.27,2.3,.21,bronze)
  bar(gate,awning,3.84,portal+.24,.052,.069,cream,'frontGlow')
  bar(gate,.219,5.18,portal+.13,.57,2.28,bronze)
  sign(gate,.527,4.16,portal-.11,2.03,uv(0,0,1024,208))
  bar(gate,.218,6.34,portal+.21,.69,.15,ivory)
  for(let j=-2;j<=2;j++)sign(gate+j*1.51,.06,6.54,1.477,H-7.04,uv(256,776,256,248))
  for(let y of [7.18,10.26,H-.45])bar(gate,.153,y,portal-.89,.31,.19,bronze)
  // The shallow flat roof stays within this long, narrow footprint.
  for(let k=1;k<bays;k++)bar(-L/2+bay*k,-4.22,H-.191,.044,7.84,.037,0x797d7b,'roof')
  for(let t of [-4*bay,gate]){
   bar(t,-4.34,H+.257,3.48,3.17,.94,0xcac7bc,'roof')
   bar(t,-4.34,H+.778,3.63,3.32,.124,0x7f8683,'roof')
   for(let j=-1;j<=1;j++)bar(t,-2.742,H+.33+j*.091,1.47,.07,.045,steel,'roof')
  }
  // The polygon is oblique to the sidewalk north of 民主西街.
  const walkX=t=>139.29-(t+138.47)*.11/189.14
  poly('paving',[[[x,z],[u,v],[u,walkX(u)],[x,walkX(x)]]],.056,0xdddad4,5.4)
 })
}
