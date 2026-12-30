// Scene coordinates are illustrative positions along the documented street or complex.
// The addresses and their sources are listed in README.md. Heights are viewing targets.
import * as T from 'three'
import {tex,wall,move,box,patch,pole,PI,max,min} from './geom.js'
export const venues=[
 ['麦当劳',28.3,111,-.05,'万达广场西门旁',17,27,3.7],
 ['新华书店',-9.6,94.7,PI-.06,'芒砀南路 12 号',12,22,3.2],
 ['佰乐台球',84.32,201.53,1.588,'万达 2 号门南侧 · 梨花里',11,17.4,3.5],
 ['诚信旅馆',-126.8,32.9,-.02,'文化街元亨大厦 3 号楼 · 2–3 层',12,17,5],
 ['正新鸡排',-158.5,16.1,1.58,'人民路元亨大厦 1 号楼 15 号',11,20,3],
 ['楠楠锅贴饺',-33.18,-281.04,-3.115,'芒砀北路烟厂宿舍 24 号',11,19.2,3.1],
 ['汉庭酒店',114,286,-1.24,'梨花里 14 号楼 · 1 层部分及 13–20 层',102,119,31.5],
 ['居然之家',26,-32,-.65,'人民中路 2–5 号 · 万达广场对面',73,121,12.1],
 ['必胜客',79.95,26.93,1.594,'万达广场 · 23 号楼 · 人民中路一侧',12.4,25.6,3.15],
 ['格林豪泰',-15.27,46.29,3.092,'砀山隅子口万达店 · 芒砀南路西侧',13.7,23.8,4.92],
 ['中国黄金',-17.1,20.05,3*PI/4,'砀山总店 · 隅子口西南角 · 主门朝东北',19.8,37,7]
]
export function seeVenue(p,orbit){
 let [,x,z,a,,near,far,h]=p
 let d=near+(far-near)*min(1,max(0,(1.14-innerWidth/innerHeight)/.68))
 if(p[0]==='中国黄金')return goldView(orbit)
 if(p[0]==='居然之家')return orbit.focus(41,-21.4,innerWidth>innerHeight?-.591:-.50,d,.115,h)
 if(p[0]==='汉庭酒店'&&innerWidth>innerHeight)return orbit.focus(142,286,-1.18,123,.275,31)
 orbit.focus(x,z,a,d,h>20?Math.asin(31/d):.117,h)
}
export function goldView(orbit){
 const dist=Math.max(26.8,Math.min(56,20.5*innerHeight/innerWidth))
 orbit.focus(-17.10,20.05,3*PI/4,dist,-Math.asin(6.35/dist),9.8)
}
const signs={
 '608-3-0':[0,'新 华 书 店','砀 山 店','#a31e1a','#fff7e7'],
 'lihua9-3-6':[1,'佰 乐 台 球','BILLIARDS','#0c2528','#61ffbd'],
 '100-1-0':[2,'诚 信 旅 馆','2–3 F','#1b3b77','#fff5dd'],
 '556-3-0':[3,'正新鸡排','文化街店','#c51f21','#ffed52'],
 '449-0-0':[4,'楠楠小吃锅贴饺','实 小 店','#ebbc64','#81231b'],
 '105-3-0':[5,'格林豪泰快捷酒店','GreenTree Inn','#00784c','#fffef6']
}
const rows=Object.values(signs),bands=rows.length+1
const nameUV=(row,l=.002,r=.998)=>[l,1-(row+.99)/bands,r,1-(row+.01)/bands]
// The bottom band holds six independent blade letters and the lobby plaque.
function greenTreeSigns(g,title,sub,bg,fg){
 const font='"PingFang SC","Microsoft YaHei",sans-serif'
 g.save();g.translate(82,63)
 g.lineWidth=4;g.beginPath();g.arc(0,0,47,0,2*PI);g.stroke()
 g.fillRect(-3,-4,6,39)
 for(let [x,y,a] of [[0,-20,0],[-17,-2,-.94],[17,-2,.94]]){
  g.beginPath();g.ellipse(x,y,9,17,a,0,PI*2);g.fill()
 }
 g.restore()
 g.fillRect(151,17,2,94)
 g.font='bold 79px '+font
 Array.from(title).forEach((ch,i)=>g.fillText(ch,224+102*i,47))
 g.font='bold 30px Arial,sans-serif'
 g.fillText(sub,579,104)
 g.fillRect(284,103,173,2);g.fillRect(701,103,173,2)
 g.setTransform(1,0,0,1,0,rows.length*128)
 g.fillStyle=bg;g.fillRect(0,0,1024,128)
 g.fillStyle=fg;g.font='bold 102px '+font
 Array.from('格林豪泰酒店').forEach((ch,i)=>g.fillText(ch,64+128*i,68))
 g.font='bold 73px '+font;g.fillText('客 房',896,50)
 g.font='bold 29px Arial,sans-serif';g.fillText('ROOMS',896,107)
}
export function shopMaterials(){
 const map=tex(1024,128*bands,(g,w,h)=>{
  for(const [i,title,sub,bg,fg] of rows){
   g.save();g.translate(0,i*128)
   g.fillStyle=bg;g.fillRect(0,0,1024,128)
   g.fillStyle=fg;g.strokeStyle=fg;g.lineWidth=2;g.textBaseline='middle';g.textAlign='center'
   if(i===5){greenTreeSigns(g,title,sub,bg,fg);g.restore();continue}
   if(i===0||i===4)g.strokeRect(10,7,1004,114)
   if(i===1){
    g.beginPath();g.arc(89,64,47,0,2*PI);g.fill();g.fillStyle=bg;g.font='bold 72px Arial';g.fillText('8',89,68);g.fillStyle=fg
   }
   if(i===3){
    for(let j=0;j<5;j++){g.fillRect(37+j*23,25,12,78)}
   }
   g.font='bold '+(i===0?102:93)+'px '+(i===0?'"STKaiti","KaiTi",':'')+'"PingFang SC","Microsoft YaHei",sans-serif'
   g.fillText(title,i===1||i===3?450:409,68,651)
   g.fillRect(775,34,3,60)
   g.font='bold '+(i===1?32:43)+'px "PingFang SC","Microsoft YaHei",sans-serif'
   g.fillText(sub,897,67,195)
   g.restore()
  }
 },false)
 return {shopNames:new T.MeshLambertMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.4,side:T.DoubleSide})}
}
export function shopFront(i,edge,bay,x,z,a,w){
 let row=signs[i+'-'+edge+'-'+bay]
 if(!row)return false
 const [id,,,bg]=row,c=parseInt(bg.slice(1),16),gold=0xe6bf7d,alum=0xe4decc
 function bar(t,y,b,W,H,D,color,mat='build'){
  const [u,v]=move(x,z,a,t,b);box(u,y,v,W,H,D,color,a,mat)
 }
 const depth=[4.65,4.4,3.4,4.5,2.08,5.8][id]
 const [ax,az]=move(x,z,a,0,depth*.5)
 patch('paving',ax,.057,az,w+1.64,depth,a,0xe5dfd5,[0,0,(w+1.64)/5,depth/5])
 const green=id===5,hotel=id===2,base=green?3.13:hotel?4.32:2.7,height=green?1.37:hotel?1.57:1.24
 bar(0,base+height/2,.52,w-.1,height+.12,.5,c)
 wall('shopNames',...move(x,z,a,0,.79),a,hotel?7.49:w-.16,base,height,0xffffff,nameUV(id))
 bar(0,base-.055,.72,w-.09,.066,.31,id===1?0x79fbc2:0xffda8a,'frontGlow')
 // Recessed double doors, windows, metal frame and glass reflections.
 bar(0,1.55,.3,w-.11,2.85,.21,0x2f3e43)
 wall('shopGlass',...move(x,z,a,0,.42),a,w-.28,.26,2.42,0xffffff,[0,.55,.84,.74])
 if(hotel){
  bar(0,3.37,.37,w-.1,1.38,.32,0x2b3a53)
  bar(0,2.76,.8,3.72,.13,1.19,0x374b6b)
  for(let j=0;j<4;j++)bar(0,.135+j*.03,1.48-j*.25,2.82,.087,.3,alum)
 }
 for(let t of [-w/2+.14,-w*.31,-1.2,0,1.2,w*.31,w/2-.14])bar(t,1.48,.47,.106,2.64,.14,hotel?gold:alum)
 for(let t of [-.16,.16])bar(t,1.31,.58,.045,.77,.086,gold)
 bar(0,.21,.53,w-.1,.18,.42,0xbcb3a3)
 if(green){
  const trim=0xf5eee0,metal=0x51483d
  // Keep the entrance inside one bay. The shelter is cantilevered above the steps.
  bar(0,2.89,.37,w-.11,.37,.23,metal)
  bar(0,4.55,.54,w-.06,.09,.56,trim)
  bar(0,2.96,1.38,4.97,.18,1.98,metal)
  bar(0,2.96,2.383,4.95,.065,.042,0xffedae,'frontGlow')
  for(let j=-2;j<=2;j++)bar(j*.94,2.857,1.92,.22,.03,.1,0xffe2af,'frontGlow')
  for(let s of [-1,1]){
   bar(s*(w/2-.24),1.6,.47,.4,2.97,.38,trim)
   bar(s*2.18,1.58,.46,.35,2.99,.39,metal)
   bar(s*2.18,1.57,.665,.045,2.63,.04,0xffe9bc,'frontGlow')
   bar(s*(w/2-.21),3.82,.799,.06,1.38,.03,trim)
  }
  for(let j=0;j<2;j++)bar(0,.108+j*.068,1.51-.39*j,4.02-j*.28,.101,.43,0xc5c1af)
  bar(0,.202,.79,3.64,.087,.34,0xdad4bc)
  bar(0,.255,.98,2.54,.023,.59,c)
  bar(3.59,1.66,.53,1.14,.6,.19,trim)
  wall('shopNames',...move(x,z,a,3.59,.637),a,1.07,1.394,.532,0xffffff,nameUV(rows.length,.752,.998))
  // A compact projecting sign reads from either direction along 芒砀南路.
  const t=-w/2+.57,offset=1.09,low=5.01,step=.89
  for(let y of [low+.43,low+4.86])bar(t,y,.46,.24,.18,.88,metal)
  bar(t,low+3*step,offset,.92,6*step+.13,.92,c)
  for(let y of [low-.055,low+6*step+.055])bar(t,y,offset,.99,.11,.99,trim)
  for(let j=0;j<6;j++){
   const uv=nameUV(rows.length,j/8+.001,(j+1)/8-.001)
   for(let s of [-1,0,1]){
    const pos=move(x,z,a,t-.47*s,offset+(s===0 ? .47 : 0))
    wall('shopNames',...pos,a+s*PI/2,.901,low+(5-j)*step,step,0xffffff,uv)
   }
  }
 }else if(id===0){
  // Book displays on either side, with four shelves.
  for(let s of [-1,1])for(let k=0;k<4;k++){
   let mid=s*3.4,y=.58+k*.38
   bar(mid,y,.74,3.6,.06,.41,0xb98e58)
   for(let j=0;j<23;j++){
    let h=.23+((j+k*7)%6)*.022
    bar(mid+(j-11)*.15,y+h*.5,.72,.13,h,.21,[0x8a5143,0xf6db9c,0x836653,0xd8ebdf,0x547b87,0x9e2025,0xd79c31][(j*3+k)%7])
   }
  }
 }else if(id===3||id===4){
  const base=id===4?0x962d1f:0xc8261a
  bar(0,2.62,1.05,w-.28,.122,1.42,base)
  for(let k=0;k<19;k++)bar((k-9)*(w-.28)/19,2.47,1.73,(w-.28)/19,.24,.085,k%2?base:0xfce2a8)
  bar(-2.73,.65,1.01,2.42,.93,.78,base);bar(-2.73,1.16,1.01,2.54,.11,.87,alum)
  if(id===4){
   for(let k=0;k<3;k++)for(let j=0;j<4-k;j++){
    const [u,v]=move(x,z,a,-3.4+k*.67,1.04),h=1.22+j*.145
    pole(u,h,v,u,h+.137,v,.296,j%2?0xe3b56d:0xc89555,14)
   }
  }else{
   for(let k=0;k<9;k++)bar(-3.69+k*.23,1.35,1.03,.17,.31,.25,k%2?0xf8c737:0xf2eed2)
  }
 }else if(id===1){
  for(let t of [-3.76,3.76,-1.28,1.28])bar(t,1.47,.56,.068,2.28,.07,0x5cd6a9,'frontGlow')
 }
 return true
}
