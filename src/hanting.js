// 梨花里 14 号楼。华住列出的酒店楼层为首层局部及 13–20 层。
// 南河东路双塔及两层商业裙楼。楼宽、层高、店面和入口参考南岸斜拍照片估计。
import * as T from 'three'
import {tex,PI,move,box,wall,patch} from './geom.js'
const ivory=0xd9d6ca,ink=0x33434a,bronze=0x957056,blue=0x195b90
const white=0xffffff
function atlas(g){
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 // Eight variants of each window. Keep these deterministic so the rest of
 // the city uses the same random sequence each time the hotel is added.
 for(let i=0;i<16;i++){
  let upper=i>7,x=(i%8)*128,y=upper?0:128
  g.save();g.translate(x,y)
  fill(0,0,128,128,upper?'#223844':'#403e3d')
  let gr=g.createLinearGradient(0,3,0,122)
  gr.addColorStop(0,'#273d4f')
  gr.addColorStop(.16,upper?'#7497ad':'#607e8e')
  gr.addColorStop(.6,upper?'#386076':'#546572')
  gr.addColorStop(1,'#243a46')
  fill(4,4,120,120,gr)
  if(i%5===3)fill(5,7,118,115,'#e2bc8f85')
  // Blackout curtains, warm lamps and soft reflected light.
  for(let j=0;j<2;j++){
   let size=(i*19+j*13)%47+4
   for(let k=0;k<size;k+=4)fill(j?119-k:5+k,7,4,115,k%8?'#dccfb690':'#fff3e49c')
  }
  if([1,10,14].includes(i)){
   let glow=g.createRadialGradient(83,87,1,83,87,45)
   glow.addColorStop(0,'#fff4bf');glow.addColorStop(.7,'#ffae59d9');glow.addColorStop(1,'#ffca7b00')
   fill(35,32,88,91,glow);fill(76,86,14,9,'#ffebbb')
  }
  g.fillStyle='#c1e1fc22';g.beginPath();g.moveTo(5,35);g.lineTo(123,10)
  g.lineTo(123,48);g.lineTo(5,95);g.fill()
  for(let k of upper?[31,97]:[44,84]){
   fill(k,3,3,121,'#233644');fill(k,3,1,121,'#8897a3')
  }
  fill(4,upper?94:31,120,3,'#253946')
  fill(5,5,118,2,'#adc4cd');fill(1,124,126,2,'#a7a9a7')
  g.restore()
 }
 // Two 512 x 256 shopfronts, carried on the same atlas as the tower.
 for(let i=0;i<2;i++){
  g.save();g.translate(i*512,256)
  let bg=g.createLinearGradient(0,0,0,256)
  bg.addColorStop(0,'#1b2935');bg.addColorStop(.36,i?'#ac7450':'#847669')
  bg.addColorStop(.83,'#374755');bg.addColorStop(1,'#1b323e')
  fill(0,0,512,256,bg)
  for(let k=0;k<16;k++){
   let u=5+k*32
   fill(u,35,1,111,'#352d30a9');fill(u+2,35,2,111,'#d8be9157')
   if(k%3===1){fill(u,2,1,57,'#252c34');fill(u-9,55,20,7,'#ffe1a6')}
   if(!i){
    for(let j=0;j<3;j++){
     fill(u-3,104+j*32,34,4,'#373232')
     fill(u,88+j*32,22,16,['#d9b192','#c8bba5','#79534a'][(k+2*j)%3])
    }
   }
  }
  if(i){fill(181,151,172,46,'#885d46');fill(180,149,175,4,'#fff0bd')}
  fill(0,0,512,256,'#36576b56')
  for(let k=0;k<6;k++){
   let x=k*85
   fill(x,0,5,256,'#182e40');fill(x+5,0,2,256,'#a7b2b7')
   fill(x+7,4,78,231,k%2?'#96d9f716':'#e0f6ff0c')
  }
  fill(0,29,512,5,'#1c313b');fill(0,126,512,3,'#f9e6c380')
  fill(0,235,512,21,'#273339')
  g.restore()
 }
}
function signs(g){
 const text=(s,x,y,h,w)=>{
  g.fillStyle=y===131?'#e1ffff':'#fff9e9';g.font='bold '+h+'px "PingFang SC","Microsoft YaHei",sans-serif'
  g.textAlign='center';g.textBaseline='middle';g.fillText(s,x,y,w)
 }
 text('汉 庭 酒 店',512,131,202,954)
 text('梨 花 里',255,326,92,464)
 text('14',766,322,112,250)
 text('汉庭酒店',262,450,97,463)
 text('L I   H U A   L I',764,450,60,454)
}
export function hantingMaterials(){
 const mapped=(map,intensity,alphaTest=0)=>new T.MeshLambertMaterial({
  map,vertexColors:true,side:T.DoubleSide,alphaTest,
  emissive:0xffffff,emissiveMap:map,emissiveIntensity:intensity
 })
 return {
  htGlass:mapped(tex(1024,512,atlas,false),.18),
  htLetters:mapped(tex(1024,512,signs,false),.78,.34)
 }
}
const hotel=[0,.5,1,1],street=[0,.25,.5,.5],number=[.628,.25,.869,.5],name=[0,0,.5,.25],roman=[.5,0,1,.25]
// Faces run south, west, north, east. Distances are measured from a common
// outer edge. Recess the wall body so all vestibules stay within the footprint.
function edge(cx,cz,width,depth,i){
 const a=PI*i/2,L=i%2?depth:width,D=(i%2?width:depth)/2
 const at=(u,d)=>move(cx,cz,a,u,D+d)
 const bar=(u,d,y,w,h,b,c,m='build')=>{
  const [x,z]=at(u,d)
  box(x,y,z,w,h,b,c,a,m)
 }
 const face=(u,d,y,w,h,uv,m='htLetters')=>wall(m,...at(u,d),a,w,y,h,white,uv)
 return {L,bar,face}
}
function tower(cx,width,west){
 // The two shop floors end at 9.1 m. Eighteen further rows of windows give
 // twenty storeys. The west hotel occupies only the top eight and part of 1F.
 const stone=west?0xc3c5c4:0xd3d3cf
 box(cx,36.1,286,width-.46,54,17.54,stone,0,'build')
 patch('roof',cx,63.115,286,width-.32,17.68,0,0x989b9d)
 for(let i=0;i<4;i++){
  const {L,bar,face}=edge(cx,286,width,18,i)
  const end=i%2===1,N=end?6:10,bay=(L-1.1)/N
  for(let f=0;f<18;f++){
   let y=9.1+3*f,guest=west&&f>=10
   // Long elevations have dense grouped window bays. The ends have two
   // banks of three small windows flanking a blank central stair core.
   if(!end){
    if(guest)bar(0,-.19,y+1.49,L-.8,2.42,.11,0x929fa6)
    bar(0,-.13,y+.17,L-.54,.115,.20,guest?0xbec6c9:0xc1bdb4)
   }
   for(let j=0;j<N;j++){
    let u=end?(j<3?-7.26+2.21*j:2.84+2.21*(j-3)):(j+.5-N*.5)*bay
    let ix=(f*3+j*5+i*2+Math.floor(j*f*1.35)+(west?0:3))%8
    let b=ix*.125,v=guest?.75:.5
    let w=end?1.08:bay-(guest?.55:.94),h=end?1.4:guest?2.11:1.91
    face(u,-.107,y+(end?.86:guest?.49:.62),w,h,[b+.002,v+.003,b+.123,v+.247],'htGlass')
   }
  }
  if(!end){
   for(let j=0;j<=N;j++){
    const u=(j-N*.5)*bay
    bar(u,-.1,36.1,.19,54,.18,stone)
    if(west&&j>0&&j<N)bar(u-.21,-.11,51.1,.22,23.8,.11,0x495359)
   }
  }
  // The name is integrated into the blue upper band of the south-facing
  // parapet. Neither tower carries a freestanding rooftop billboard.
  bar(0,-.153,64.58,L,2.96,.306,stone,'roof')
  bar(0,-.14,66.18,L,.24,.28,0xc3c3bc,'roof')
  if(!end){
   bar(0,.009,64.49,L-1.22,1.88,.018,0x3b4a51,'roof')
   for(let j=1;j<N;j++)bar((j-N/2)*bay,.024,64.49,.26,1.94,.02,stone,'roof')
   if(west&&i===0){
    bar(0,0,64.62,20.77,3.16,.1,blue,'roof')
    face(0,.061,63.18,18.24,2.87,hotel)
   }
  }else{
   for(let u of [-5.52,5.52])bar(u,.006,64.66,3.34,1.22,.028,0x5f6869,'roof')
  }
 }
 // Roof plant below the parapet, with no overhanging or floating panels.
 box(cx,64.44,284.2,10.5,2.66,6,0xbebbb6,0,'roof')
 box(cx,65.85,284.2,10.83,.16,6.32,0x939798,0,'roof')
 for(let s of [-1,1])for(let j=0;j<3;j++){
  let x=cx+s*(8.5+j*2.8)
  box(x,63.77,285.3,2.08,1.33,3.6,0xd1d1c8,0,'roof')
  for(let z of [284.43,286.13]){
   box(x,64.47,z,1.4,.1,1.4,0x59656a,0,'roof')
   box(x,64.57,z,.39,.15,.39,ivory,0,'roof')
  }
 }
}
function podium(){
 // One continuous riverfront plinth. Keep the setback between the tower
 // fronts and the illuminated bronze cornice visible from above.
 box(142.5,4.44,282.5,109.8,9.08,31.8,ink,0,'build')
 patch('roof',142.5,9.094,282.5,110.98,32.98,0,0xa19f94)
 for(let i=0;i<4;i++){
  const {L,bar,face}=edge(142.5,282.5,111,33,i)
  const count=i%2?4:14,w=L/count
  bar(0,-.304,.06,L,.23,.585,0x7b7974)
  bar(0,-.305,8.44,L,1.32,.61,bronze)
  bar(0,-.27,4.42,L,1.18,.53,0x795139)
  for(let y of [3.86,4.97,7.85,8.82])bar(0,-.005,y,L,.105,.05,0xffcc79,'glow')
  for(let j=0;j<count;j++){
   const u=w*(j+.5-count/2),entry=i===0&&j===3
   for(let k=0;k<2;k++){
    const b=entry&&!k?.5:0
    face(u,-.509,k?5.06:.13,w-.18,k?2.69:3.65,[b+.002,.006,b+.498,.493],'htGlass')
   }
   bar(u,-.45,5.13,w,.16,.21,bronze)
   for(let k of [-1,0,1])bar(u+w*k/3,-.42,6.44,.074,2.64,.19,0x61493b)
   bar(u-w/2+(j?0:.135),-.3,3.94,.27,7.88,.6,ivory)
   if(j===count-1)bar(L/2-.135,-.3,3.94,.27,7.88,.6,ivory)
   if(entry){
    bar(u,-.06,4.42,w-.32,1.05,.14,blue)
    face(u,.024,3.98,4.1,.88,name)
    for(let s of [-1,1]){
     bar(u+s*1.6,-.31,1.9,.12,3.75,.31,blue)
     bar(u+s*2.21,-.23,3.66,1.03,.075,.41,0xffdb92,'glow')
     bar(u+s*.14,-.41,1.46,.046,1.05,.14,0xeec58f)
    }
    face(u+3,.024,4.08,.82,.7,number)
   }else if((i===0&&[0,9,13].includes(j))||(i%2&&j===2)){
    face(u,.014,3.98,4.1,.9,i===0&&j===9?roman:street)
   }
  }
 }
 patch('paving',142.5,.042,300.05,111,3.3,0,0xeee2d3,[0,0,22,.64])
 patch('paving',114.75,.043,304.25,9.2,5.5,0,0xeee2d3,[0,0,1.83,1.06])
 for(let x of [110.6,118.9])patch('build',x,.049,303,.21,8,0,0x84796f)
 patch('build',114.75,.057,299.56,3.48,1.11,0,0x344458)
}
export function hanting(){
 podium()
 tower(114,39,true)
 tower(176,37,false)
}
