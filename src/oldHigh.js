// 人民东路老砀中。控制点是 1200 px 参考图的像素，所有尺寸为场景米，见老砀中校绘.md。
import {cityWide} from './jt-mode.js'
import * as T from 'three'
import {PI,sin,cos,hypot,atan2,tex,move,box,patch,wall,quad,pole,poly,eachLine} from './geom.js'
export const oldWalks=[],oldPathLights=[],oldGardenBushes=[]
const cp=(u,v)=>[1384.3152+(u-600)*.59748,62.114+(v-600)*.59476]
const outline=[[438,190],[800,214],[811,259],[823,282],[857,284],[887,256],[962,262],[938,606],[848,600],[850,702],[825,706],[815,807],[308,778],[349,428],[406,430]]
const boundary=outline.map(p=>cp(...p)),buildings=[],fields=[],blockers=[],trees=[],spots=[]
export const oldPlan={boundary,buildings,fields,blockers,trees,spots}
const white=0xffffff,ivory=0xf3e9da,red=0xa44839,bronze=0x645344,green=0x275e56,dark=0x414548
const uv=(x,y,w,h)=>[(x+1)/2048,1-(y+h-1)/1024,(x+w-1)/2048,1-(y+1)/1024]
const lettering=uv(0,0,2048,192),museum=uv(1792,192,128,768),study=uv(0,512,1024,352)
function atlas(g){
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const font=(s,n,d='bold')=>{g.textAlign='center';g.textBaseline='middle';g.font=d+' '+n+'px '+s}
 const gold=g.createLinearGradient(0,0,0,192)
 ;['#ad6024','#ffda7e','#ffd177','#bd7021','#ffe592'].forEach((c,i)=>gold.addColorStop(i/4,c))
 const ink='"STKaiti","Kaiti SC","KaiTi","Songti SC",serif'
 font(ink,163)
 Array.from('安徽省砀山中学').forEach((s,i)=>{
  const x=1024+(i-3)*300
  for(const [k,c]of [[6,'#6d4419'],[3,'#f6b74a'],[0,gold]]){g.fillStyle=c;g.fillText(s,x+k*.6,94+k)}
 })
 rect(1792,192,128,768,'#6d9977')
 font(ink,105)
 Array.from('校史陈列馆').forEach((s,i)=>{g.fillStyle='#3b3627';g.fillText(s,1858,311+i*133);g.fillStyle='#efc468';g.fillText(s,1855,308+i*133)})
 for(let i=0;i<7;i++){
  const x=i*256
  const q=g.createLinearGradient(0,192,0,448)
  q.addColorStop(0,'#152433');q.addColorStop(.43,i===4?'#2d6c66':['#56757c','#758490','#445a6a'][i%3]);q.addColorStop(1,'#26363f')
  rect(x,192,256,256,'#3e484d');rect(x+5,197,246,240,q)
  if(i===1||i===3)for(let j=1;j<8;j++)rect(x+7*j,201,8,231,j%2?'#dbcbbb99':'#ddd2bc66')
  if(i===2||i===3)rect(x+94,254,74,181,'#1f2933')
  const frame=i<4?'#e5e1d6':i===4?'#25332e':'#31272a'
  for(let u of i>=5?[7,125,245]:[6,86,169,245])rect(x+u,198,5,240,frame)
  for(let t of [198,250,433])rect(x+7,t,242,5,frame)
  if(i===5)for(let k=0;k<4;k++){
    rect(x+24+55*k,208,7,34,frame);rect(x+36+55*k,270,6,154,frame)
    rect(x+15+55*k,262,46,8,frame);rect(x+15+55*k,420,46,6,frame)
  }
  if(i===6)for(let t=0;t<2;t++){rect(x+12+122*t,347,105,81,'#342a29');rect(x+19+122*t,354,91,67,'#673e2e')}
  rect(x+8,204,236,6,'#d2f2fb33')
 }
 rect(0,512,1024,352,'#2c3b3a')
 for(let i=0;i<6000;i++)rect((i*1737)%1024,512+i*643%351,2+i%16,1,'#edf6ec15')
 font(ink,106,'normal')
 g.fillStyle='#f2dbc1';g.fillText('静 心　理 性',513,607)
 g.fillStyle='#dbe8e7';g.fillText('决 胜 高 考',516,757)
 font(ink,32,'normal');g.fillText('高 三',919,817)
 rect(1024,512,720,110,'#167b90');font('sans-serif',52)
 g.fillStyle='#fbf7e9';g.fillText('砀山县心理健康教育中心',1384,572)
 rect(1024,624,720,120,'#a52e28');font(ink,62)
 g.fillStyle='#ffe591';g.fillText('团结　文明　求实　创新',1384,685)
}
export function oldMaterials(){
 const mat=(map,o)=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,...o})
 const sign=tex(2048,1024,atlas,false)
 const brick=tex(384,384,g=>{
  g.fillStyle='#ccc8ba';g.fillRect(0,0,384,384)
  for(let k=0;k<32;k++)for(let i=-1;i<12;i++){
    const p=95+(i*13+k*11+100)%35
    g.fillStyle='rgb('+p+','+(p-1)+','+(p+1)+')';g.fillRect(32*i+16*(k%2),k*12,30.6,10.8)
  }
 })
 const tiles=tex(256,256,g=>{
  g.fillStyle='#696a6a';g.fillRect(0,0,256,256)
  for(let j=0;j<8;j++)for(let k=0;k<8;k++){
    const x=j*32,y=k*32
    const t=g.createLinearGradient(x,0,x+32,0)
    t.addColorStop(0,'#4b4d52');t.addColorStop(.33,'#93969b');t.addColorStop(1,'#3c4147')
    g.fillStyle=t;g.fillRect(x,y,32,30)
  }
 })
 return {oldHS:mat(sign,{alphaTest:.28,emissive:0xffffff,emissiveMap:sign,emissiveIntensity:.19}),oldStone:mat(brick),oldTile:mat(tiles)}
}
// Run once for the serializable plan and once inside the renderer. No DOM or texture access at import.
let render=false
function frame(x,z,a=.057){
 const q=(u=0,v=0)=>move(x,z,a,u,v)
 const point=(u,y,v)=>{const [m,n]=q(u,v);return [m,y,n]}
 const rect=(u,v,w,d)=>[[u-w/2,v-d/2],[u+w/2,v-d/2],[u+w/2,v+d/2],[u-w/2,v+d/2]].map(r=>q(...r))
 const b=(u,y,v,w,h,d,c,m='solid',r=0)=>render&&box(...point(u,y,v),w,h,d,c,a+r,m)
 const p=(u,y,v,w,d,c,m='solid',r=0,scale=4)=>render&&patch(m,...point(u,y,v),w,d,a+r,c,[0,0,w/scale,d/scale])
 const board=(u,y,v,w,h,t,r=0,m='oldHS',c=white)=>render&&wall(m,...q(u,v),a+r,w,y,h,c,t)
 const tube=(A,B,r,c,n=6,R=r,m='solid')=>render&&pole(...point(...A),...point(...B),r,c,n,R,m)
 const block=(u,v,s,t,r,h=3,k='pole')=>{if(!render)blockers.push([...q(u,v),...q(s,t),r,h,k])}
 const hull=(u,v,w,d,h,name)=>{if(!render)buildings.push([rect(u,v,w,d),h,name])}
 const field=(u,v,w,d,c)=>{if(!render)fields.push([rect(u,v,w,d),c])}
 const tree=(u,v,k='tree')=>{if(!render)trees.push([k,...q(u,v)])}
 const spot=(name,u,v,yaw,dist,tilt,height,wx,wz,wa=yaw)=>{
  if(!render)spots.push({name,view:[...q(u,v),a+yaw,dist,tilt,height],walk:[...q(wx,wz),a+wa]})
 }
 function roof(u,v,y,w,d,rise,col=0x9cabb6,hip=true){
  if(!render)return
  const end=hip?(w-d)*.5:w*.5
  for(const s of [-1,1]){
   const A=point(u-w/2,y,v+s*d/2),B=point(u+w/2,y,v+s*d/2),C=point(u+end,y+rise,v),D=point(u-end,y+rise,v)
   quad('oldTile',A,B,C,D,col,[0,0,w/1.25,d/3])
   const E=point(u+w*s/2,y,v-d/2),F=point(u+w*s/2,y,v+d/2),G=point(u+s*end,y+rise,v)
   quad(hip?'oldTile':'oldStone',E,F,G,G,hip?col:white,[0,0,d/1.5,rise/1.5])
   b(u,y-.14,v+s*d/2,w,.25,.23,0x434956)
   if(hip)for(let t of [-1,1])tube([u+w*s/2,y+.08,v+t*d/2],[u+s*end,y+rise+.08,v],.12,0x42444e,6)
  }
  b(u,y+rise+.09,v,end*2+.22,.18,.23,0x494854)
 }
 return {q,point,rect,b,p,board,tube,block,hull,field,tree,spot,roof,a}
}
const pix=(u,v,a)=>frame(...cp(u,v),a)
function retract(m,sign,span,width){
 const {b,tube,block}=m
 const l=span-width
 block(l*sign,0,span*sign,0,.28,1.63,'wall')
 for(let i=0;i<=12;i++){
  const u=sign*(l+i*width/12)
  b(u,.83,0,.055,1.61,.33,0xb8bec0,'detail')
  if(i!==12)for(let k of [0,1])tube([u,k?1.48:.21,.195],[u+sign*width/12,k?.21:1.48,.195],.027,0xd3d4cc,4)
  if(i%2===0)b(u,.107,0,.14,.21,.448,dark)
 }
 b(sign*l,.82,0,.54,1.61,.52,0x727b7e)
 for(let j=0;j<4;j++)b(sign*l,.25+j*.32,.273,.51,.17,.045,j%2?0xf5c531:dark)
}
function southGate(){
 const m=frame(1423.2,175.1,.057),{b,p,board,block,roof,hull,spot}=m
 const stone=0xe3ded4
 spot('南大门',0,0,-PI/2,32,.115,4.75,0,17)
 for(const s of [-1,1]){
  // The central and two narrow openings go all the way through the deep façade.
  for(const [x,w] of [[8.9,2.8],[15.03,2.56]]){
   b(s*x,3.4,0,w,6.8,6.2,stone)
   b(s*x,.29,0,w+.08,.58,6.3,0x989798)
   hull(s*x,0,w,6.2,6.8,'南门石柱')
  }
  b(s*12,2.04,0,3.47,.56,6.19,stone)
  block(s*10.2,0,s*13.8,0,.23,2.33,'wall')
  b(s*12,4.25,0,3.47,.55,6.19,stone)
  b(s*12,1.05,0,3.54,2.1,6,0x637278)
  board(s*12,.08,3.05,3.48,1.75,uv(1024,192,256,256))
  b(s*12,2.78,0,3.54,5.46,.73,0xcac5ba)
  board(s*12,2.29,.384,3.45,1.58,uv(1024,192,256,256))
  hull(20*s,-.4,7.38,7.7,7.4,'门卫室')
  b(s*20,3.46,-.4,7.38,6.92,7.7,stone)
  b(s*20,.33,-.4,7.44,.66,7.78,0x9a978e)
  for(const y of [.77,4.08]){
   for(const x of [18.06,21.63])board(x*s,y,3.47,1.76,1.95,uv(1024,192,256,256))
   for(const v of [-2.27,1.2])board(23.71*s,y,v,2,2,uv(1024,192,256,256),-s*PI/2)
  }
  roof(20*s,-.4,7.05,10,9.65,1.53)
  retract(m,s,7.5,3.7)
  for(let y=1;y<6.7;y+=1.02){
   b(s*8.9,y,3.111,2.8,.018,.024,0x98938f,'detail')
   b(s*15,y,3.111,2.55,.018,.024,0x98938f,'detail')
   b(s*20,y,3.456,7.4,.018,.022,0x9f9c95,'detail')
  }
 }
 for(let z of [-2.59,2.59]){
  b(0,6.57,z,32.61,1.25,1.02,stone)
  b(0,9.26,z,32.61,2.54,1.02,stone)
  for(let t of [-15.4,-10.32,-8.5,-6,-3,0,3,6,8.5,10.32,15.4])b(t,7.55,z,Math.abs(t)>14?1.8:.86,.98,1.02,stone)
  for(let t of [-12.97,12.97])b(t,7.57,z,.63,.99,1.02,stone)
  for(const y of [6.6,8.07,9.28,10.38])b(0,y,z+Math.sign(z)*.519,32.61,.023,.025,0xaba8a3,'detail')
  for(let t=-15.25;t<15.8;t+=1.13){
   for(const [cy,h] of [[6.55,1.2],[9.2,2.27]])b(t,cy,z+Math.sign(z)*.52,.021,h,.021,0xaba8a3,'detail')
  }
 }
 b(0,7.56,0,32.6,.9,1.13,0x434440)
 b(0,10.54,0,32.9,.31,6.63,0xbcb6a9)
 b(0,10.99,0,32.57,.84,6.18,stone)
 b(0,11.53,0,36.47,.25,8.66,0x414450)
 for(let t=-17.9;t<=18;t+=.4)b(t,11.35,0,.136,.23,8.53,0x45464a,'detail')
 for(let u=-15;u<=15;u+=5)for(let s of [-1,1]){
  b(u,10.84,s*3.22,.54,.45,.51,0x4a4947)
  b(u,11.12,s*3.45,1.54,.19,.59,0x3c3d42)
  for(let k of [-1,1])b(u+k*.56,11.26,s*3.53,.21,.25,.82,0x444b51)
 }
 for(let t=-6;t<=6;t+=3)b(t,5.81,2.81,.36,.19,.36,0xfdf1c9,'glow')
 roof(0,0,11.76,37.21,9.34,2.1)
 board(0,8.16,3.14,13.36,1.43,lettering)
 board(0,8.16,-3.14,13.36,1.43,lettering,PI)
 p(0,.015,-6.6,30,22,0xd9d6d2,'paving')
}
function northGate(){
 const m=frame(1527.1,-119.9,PI+.056),{b,p,board,tube,hull,block,spot}=m
 spot('北大门',0,0,-PI/2,23,.14,3.84,0,13)
 for(const s of [-1,1]){
  hull(7.7*s,0,4.5,5,7.71,'北门门房')
  b(s*7.7,3.5,0,4.5,7,5,0xe5d7c1)
  b(s*7.7,.28,0,4.56,.56,5.06,0x746551)
  for(let k of [-1,1])board(s*7.55,.99,k*2.53,3.02,1.9,uv(1024,192,256,256),k===1?0:PI)
  board(s*5.431,1.03,.1,3,1.9,uv(1024,192,256,256),s*PI/2)
  for(let x of [5.6,9.19,9.66])b(x*s,3.51,2.65,.196,6.9,.23,x===9.19?bronze:ivory)
  for(let x of [5.96,8.97]){
   b(x*s,3.82,2.69,.19,1.5,.21,bronze)
   b(x*s,3.82,2.808,.118,1.24,.056,0xffda9b,'glow')
  }
  retract(m,s,5.4,3.19)
  for(let i=0;i<2;i++){
   const u=s*(6.58+i*2.11)
   tube([u,0,5],[u,.28,5],.35,0xa6a199,8,.3)
   tube([u,.24,5],[u,.57,5],.22,0xccc9be,10,.39)
   tube([u,.57,5],[u,.88,5],.39,0xc5bda8,10,.005)
   block(u,5,u,5,.39,.88)
  }
 }
 b(0,6.63,0,20,1.49,5.04,0xe3d3b4)
 b(0,7.66,0,22.55,.46,6.85,0x3e3b3c)
 b(0,8.52,0,19.96,1.39,4.85,0x434854)
 board(0,7.92,2.458,15.22,1.23,lettering)
 for(let x=-10.87;x<11;x+=.22)b(x,7.38,0,.093,.29,6.67,0x574c41,'detail')
 for(const y of [6.58,6.89,7.86,9.23])b(0,y,2.678,y===7.86?22.4:19.34,.084,.121,0xffdea6,'glow')
 for(let i=-4;i<=4;i++){
  const u=i*2.39
  tube([u,9.2,0],[u,10.39,0],.025,dark)
  if(render)quad('solid',m.point(u,9.77,0),m.point(u+.72,9.85,.15),m.point(u+.72,10.28,.15),m.point(u,10.35,0),[0xe36449,0x48a065,0x4298bf,0xfed244][(i+4)%4])
 }
 for(let i of [-.145,.145])p(i,.035,6,.113,14,0xf6c566,'paint')
}
function tower(u,v,w,d,f,kind,a=.051){
 const m=pix(u,v,a),{b,p,hull,board}=m,side=d/2,L=kind==='公寓楼'?3.28:3.61,h=f*L+.31
 const lodge=kind==='公寓楼',tall=kind==='教学楼',south=tall&&v>570,clad=lodge||kind==='食堂'
 const color=clad?(lodge?0xad5043:0xb84f40):0xf1eee5
 hull(0,0,w,d,h+1.16,kind)
 if(!render){
  if(tall)blockFront(m,w,side,h,south)
  return m
 }
 b(0,h/2,0,w,h,d,color,'build')
 b(0,.54,0,w+.26,1.08,d+.24,0x746e67)
 b(0,h+.32,0,w+.46,.71,d+.46,lodge?0xad4338:ivory)
 b(0,h+.73,0,w-.41,.16,d-.43,kind==='东侧场馆'?0x6384b8:0x828083)
 for(let s of [-1,1]){
  const a=s<0?PI:0
  let n=Math.round(w/(lodge?3.7:4.26)),step=w/n
  const corridor=s>0&&south
  for(let j=0;j<f;j++){
   const y=L*j
   b(0,y+L-.13,side*s,w+.26,.24,.59,clad?ivory:0xdddcd5)
   if(corridor){
    b(0,y+L*.5,side+.03,w-.62,L-.19,.13,0x706f6d)
    b(0,y+.4,side+1.36,w,.8,.16,0xf7f6ed)
    b(0,y+.99,side+1.36,w,.06,.104,0x464950)
    b(0,y+.04,side+.74,w,.19,1.51,0xdedcd4)
   }
   for(let k=0;k<n;k++){
    const t=step*(k+.5)-w/2,window=uv(((k+j*3)%4)*256,192,256,256)
    board(t,y+.75,side*s+.159*s,step*.76,L-.99,window,a)
    b(t,y+.738,side*s,step*.814,.115,.54,lodge?ivory:0xd3d5d4,'detail')
    if(corridor)b(t-step*.47,y+L/2,side+1.34,.23,L,.3,white)
    if(lodge&&s===1&&k%2===1){
     b(t-step*.35,y+.74,side+.39,.78,.55,.5,0xe6d9cb,'detail')
     b(t-step*.35,y+.74,side+.654,.59,.4,.06,0x676c6d,'detail')
    }
   }
  }
  b(0,h+.88,side*s,w+.08,.16,.29,clad?ivory:0xa35547)
  for(let k=0;k<3;k++){
   let t=w*(-.37+.37*k)
   b(t,h+1.32,s*1.13,3.25,1.31,2.57,tall?0x527093:0x94877a,'build')
   b(t,h+2.06,s*1.13,3.48,.2,2.81,0xc6b9a6)
  }
  if(!lodge)for(let j=0;j<f;j++)for(let v of [-.24,.24])board(s*(w/2+.053),j*L+.79,d*v,1.8,1.97,uv(256,192,256,256),-s*PI/2)
  for(let j=1;j<=f;j++)b(s*(w/2),j*L-.13,0,.17,.19,d+.33,clad?ivory:0x9d574a)
 }
 if(tall){
  for(let s of [-1,1]){
   const x=(south?.188:.064)*w*s
   b(x,h*.54,side+.85,3.56,h*1.08,1.92,0xe5e5df)
   b(x,h*.54,side+1.85,2.66,h, .17,0x516577)
   for(let j=1;j<=f;j++)b(x,L*j,side+2,2.8,.16,.15,0xcbc9c1)
  }
  if(south){
   b(0,h*.535,side+1.08,11,h*1.07,2.36,ivory)
   b(0,h*.54,side+2.4,8.41,h*.96,.35,0xe5dfd1)
   board(0,h-1,side+2.62,11.66,1.96,uv(1024,512,720,110))
   board(0,3.88,side+2.64,6.51,1.55,uv(1024,624,720,120))
   board(0,.1,side+2.66,4.1,3.18,uv(1024,192,256,256))
   b(0,3.58,side+3.25,10.46,.4,2.44,0xf7f5e7)
  }
 }
 return m
}
function blockFront(m,w,v,h,south){
 if(south){
  m.block(-w*.5,v+1.31,w*.5,v+1.31,.16,h,'wall')
  m.block(-5.14,v+2.27,5.14,v+2.27,.32,h,'wall')
 }
 for(let s of [-1,1]){
  const x=s*w*(south?.188:.064)
  m.block(x-1.47,v+1.71,x+1.47,v+1.71,.33,h,'wall')
 }
}
function academic(){
 for(const [u,v,w] of [[506,228,53],[632,238,53],[755,249,49],[497,286,50],[630,297,51],[746,307,53]])tower(u,v,w,13.1,6,'公寓楼')
 const n=tower(680,521,117,19,6,'教学楼')
 tower(676,608,125,10.7,5,'教学楼')
 tower(718,385,52,50,3,'食堂')
 tower(788,400,13,46,2,'附楼')

 tower(593,718,52,9.7,4,'校舍')
 tower(742,721,47,9,4,'校舍')
 tower(791,753,18.5,26,3,'校舍')
 const m=pix(674,384,PI*.5+.052)
 for(let i=-9;i<9;i++){
  const a=i*PI/22,t=(i+1)*PI/22,v=r=>[15.4*sin(r),-3+11*cos(r)]
  const [x,z]=v(a),[u,w]=v(t),r=atan2(w-z,u-x),l=hypot(u-x,w-z)
  m.block(x,z,u,w,.19,11,'wall')
  m.b((x+u)/2,5.49,(z+w)/2,l+.064,11,.34,green,'solid',r)
  m.b(x,5.49,z,.15,10.99,.52,0x869a92)
  for(let y of [3.54,7.24,10.8])m.b((x+u)/2,y,(z+w)/2,l+.061,.73,1.17,red,'solid',r)
 }
 if(render){
  const p=Array.from({length:19},(_,i)=>m.q(15.4*sin((i-9)*PI/22),-3+11*cos((i-9)*PI/22)))
  poly('roof',[p],11.14,0xaeb0a4)
 }
 n.spot('教学楼',-13,18,-.605,123,.436,4.7,-48,25,-.53)
 const q=pix(601,376,.052)
 q.p(0,.021,0,54,66,0xf0d9bf,'paving')
 for(let k=-8;k<=8;k++){
  q.p(3*k,.032,0,.087,66,0xb17d69)
  q.p(0,.032,3*k,54,.087,0xb17d69)
 }
 q.tube([0,.02,0],[0,.34,0],10.14,0xc5aa8d,36)
 q.tube([0,.35,0],[0,.55,0],9.8,0x69743e,36)
 q.tube([0,.56,0],[0,.86,0],3.3,0xe8dfc5,16,2.86)
 if(render)for(const [r,h,c,n] of [[10.14,.34,0xc5aa8d,36],[9.8,.55,0x69743e,36],[2.86,.86,0xe8dfc5,16]]){
  poly('solid',[Array.from({length:n},(_,i)=>q.q(r*cos(i*2*PI/n),r*sin(i*2*PI/n)))],h,c)
 }
 q.block(0,0,0,0,2.87,4.9)
 for(let i=0;i<10;i++)q.tree(8.15*cos(i*.2*PI),8.15*sin(i*.2*PI),'bloom')
 for(const s of [-1,1]){
  q.tube([0,.86,0],[s*1.8,4.25,.23],.47,0xffecd4,7,.073)
  q.tube([s*1.8,4.25,.23],[s*.4,5.53,.33],.12,0xf4e2bd,7,.036)
 }
 for(let i=0;i<3;i++){
  const u=19+i*2
  q.tube([u,0,-16],[u,13-i%2,-16],.077,0xcccfcb,6,.035)
  q.block(u,-16,u,-16,.12,13)
 }
 q.b(21,.205,-16,7,.411,2.85,0x986e61)
 if(render)quad('solid',q.point(19,12.88,-16),q.point(16.75,12.64,-15.79),q.point(16.75,11.08,-15.79),q.point(19,11.39,-16),0xc62320)
}
function fences(){
 eachLine(boundary,(x,z,u,v,a,d,i)=>{
  const sections=i===3?[]:i===11?[[0,66],[116,d]]:[[0,d]]
  for(let [s,t]of sections){
   const [p,q]=move(x,z,a,(s+t)/2)
   if(!render)blockers.push([...move(x,z,a,s),...move(x,z,a,t),.17,2.16,'wall'])
   else{
    box(p,.99,q,t-s,2,.33,i===11?0xccc9ba:0xd5c4ae,a,'build')
    box(p,2.045,q,t-s,.172,.484,0x67635d,a,'build')
    for(let k=s;k<t;k+=5.2){
     const [m,n]=move(x,z,a,k)
     box(m,1.08,n,.47,2.21,.53,0xd7c7ac,a,'detail')
    }
   }
  }
 })
}
function assemble(){
 southGate();academic();ding();sports();garden();northGate();fences();walkways()
}
export function buildOld(){
 render=true
 try{assemble()}finally{render=false}
}
function ding(){
 const m=pix(579,670),{q,point,b,p,tube,board,block,hull,roof,spot}=m
 // The rear roof intersects at a right angle. The shorter western projecting bay
 // and the recessed loggia are separate from the T-shaped core.
 const x=-6.34
 spot('丁字楼',-3,5,-.64,22,.125,4.36,-8.9,15.9,-1.216)
 function brick(u,v,w,d,h){
  hull(u,v,w,d,h+2.16,'丁字楼')
  b(u,h*.5,v,w,h,d,0x968f81)
  b(u,.626,v,w+.11,1.252,d+.107,0xc6c0aa)
  if(render)eachLine(m.rect(u,v,w,d),(X,Z,U,V,A,D)=>{
   const [j,k]=move((X+U)/2,(Z+V)/2,A,0,-.032)
   wall('oldStone',j,k,A+PI,D,1.235,h-1.235,white,[0,0,D/3.09,(h-1.235)/2.55])
  })
 }
 brick(x,0,7.33,15.46,7.6)
 brick(4.13,-.27,13.58,7.44,7.6)
 brick(x+.62,8.66,4.41,1.83,3.47)
 frame(...q(x,0),m.a+PI*.5).roof(0,0,7.67,16.05,8.07,2.3,0xb4a795,false)
 b(-11.19,7.61,0,1.95,.17,15.95,0x53382d)
 if(render)quad('oldTile',point(-12.25,7.68,-7.98),point(-12.25,7.68,7.98),point(-9.79,7.9,7.98),point(-9.79,7.9,-7.98),0xc69f79,[0,0,12,1.98])
 for(let i=-42;i<=42;i++)b(-11.46,4.29,i*.152,.056,.53,.048,0x743c29,'detail')
 b(-11.46,4.57,0,.113,.079,13,0x4f271c)
 for(let y of [.1,.2])b(-10.89,y-.05,7.39+(y===.1?.61:.33),2.5,.1,.57,0xb7aba0)

 roof(4.11,-.27,7.67,14.17,8.09,2.3,0xb4a795,false)
 roof(x+.62,8.69,3.5,5.11,2.43,1.02,0xbfac8e)
 for(let s of [-1,1]){
  for(let y of [1,4.74]){
   board(x,y,s*7.78,1.59,2,uv(1280,192,256,256),s<0?PI:0)
   board(10.981,y,-.24,1.58,2.05,uv(1280,192,256,256),-PI/2)
   b(11.03,y+2.06,-.24,.2,.13,2.05,0x544c44)
  }
  tube([x,8.53,s*7.89],[x,8.53,s*8.08],.358,0x27231f,8)
  if(render){
   const path=Array.from({length:8},(_,i)=>point(x+cos(i*PI/4)*.36,8.53+sin(i*PI/4)*.36,s*8.09))
   for(let i=0;i<8;i++)quad('solid',path[i],path[(i+1)%8],point(x,8.53,s*8.09),point(x,8.53,s*8.09),0x1e2224)
  }
 }
 for(let i=0;i<4;i++){
  const u=-.76+i*3.28
  for(let s of [-1,1])for(let j=0;j<2;j++){
   const door=j===0&&i%2===1
   board(u,door?.25:1.08+3.58*j,-.27+s*3.779,1.37,door?2.58:1.89,uv(door?1536:1280,192,256,256),s===1?0:PI)
   b(u,3.04+3.58*j,-.27+s*3.81,1.79,.117,.28,0x5d534a)
  }
  tube([u,0,6.28],[u,.27,6.28],.71,i%2?0x7b99a2:0xb3685b,8)
  const h=2.3+(i%3)*.37
  tube([u,.26,6.28],[u,h,6.28],.137,0x53402d,7,.09)
  block(u,6.28,u,6.28,.32,h)
  for(let k=0;k<14&&render;k++){
   const a=k*2*PI/14,r=1.19+.18*(k%3),y=h+.3-.29*(k%4)
   const leaf=(a,r,y)=>point(u+cos(a)*r,y,6.28+sin(a)*r)
   quad('solid',leaf(a,0,h),leaf(a-.23,.73*r,h+.47),leaf(a,r,y),leaf(a+.23,.73*r,h+.49),k%2?0x38713a:0x547c38)
  }
 }
 for(let j=-2;j<=2;j++){
  const v=3.51*j
  tube([-11.48,.26,v],[-11.48,7.66,v],.333,0x726d65,12)
  tube([-11.48,0,v],[-11.48,.97,v],.347,0xe2dbc4,12)
  block(-11.48,v,-11.48,v,.35,7.72)
  for(let y of [.79,4.65])board(-10.09,y,v,1.22,1.95,uv(1280,192,256,256),PI/2)
 }
 b(-10.78,3.94,0,1.87,.23,14.68,0xbfa98e)
 b(-10.78,.121,0,2.09,.24,15.3,0xbba992)
 b(-10.79,5.82,7.43,1.62,3.65,.19,bronze)
 board(-10.78,4.09,7.56,1.47,3.45,museum)
 board(x+.6,.81,9.63,1.86,2.23,uv(1280,192,256,256))
 b(x+.6,3.05,9.66,2.04,.11,.2,dark)
 p(4.4,.045,-6.38,13,3.3,0xd3edb4,'lawn')
 p(4.7,.054,13,12,2.1,0xc1c1b6,'paving')
}
function sports(){
 const m=pix(422,590,.089),{point,p,b,tube,hull,spot,block,tree}=m
 spot('西操场',0,2,-2.97,119,.547,1.96,35,2,-3.05)
 const capsule=(r,y=0)=>Array.from({length:98},(_,i)=>{
  const a=(i%49)*PI/48+(i>=49?PI:0)
  return point(r*cos(a),y,42.2*(i<49?1:-1)+r*sin(a))
 })
 const path=r=>capsule(r).map(([x,y,z])=>[x,z])
 if(!render)fields.push([path(43.72),'#bd7361'],[path(36.07),'#568867'])
 else{
  poly('walk',[path(43.72)],.052,0xc86d4b,2)
  poly('walk',[path(36.07)],.063,0xce835a,2)
  for(let i=0;i<=6;i++){
   const P=capsule(36.2+i*1.22,.093),Q=capsule(36.2+i*1.22+.088,.093)
   for(let j=0;j<P.length;j++){
    const k=(j+1)%P.length
    quad('paint',P[j],P[k],Q[k],Q[j],0xffdfb6)
   }
  }
 }
 for(let k=-5;k<=5;k++)p(0,.091,9.44*k,66,9.44,k%2?0x498a6d:0x407e61,'walk')
 function line(u,v,w,d,a=0){p(u,.109,v,w,d,0xf4f2d6,'paint',a)}
 function ring(x,z,r){for(let k=0;k<48;k++){const a=k*PI/24;line(x+r*cos(a),z+r*sin(a),.133*r,.107,a+PI*.5)}}
 ring(0,0,9.15);line(0,0,63,.115)
 for(let s of [-1,1]){
  line(s*31.5,0,.12,101);line(0,s*50.5,63,.12)
  for(let [w,d] of [[40,16.5],[18.3,5.5]]){
   line(0,s*(50.5-d),w,.124)
   for(let k of [-1,1])line(k*w/2,s*(50.5-d/2),.123,d)
  }
  b(0,2.44,s*50.5,7.41,.116,.13,white)
  for(let k of [-1,1]){
   b(k*3.65,1.22,s*50.5,.113,2.44,.113,white)
   tube([k*3.65,2.44,s*50.5],[k*3.65,.09,s*52.59],.043,white)
   block(k*3.65,s*50.5,k*3.65,s*52.6,.07,2.5)
  }
  for(let k=-12;k<=12;k++)tube([k*.3,2.42,s*50.5],[k*.3,.13,s*52.5],.012,0xf7e5d1,4,.012,'detail')
  line(40*s,-s*39.48,7.3,.085)
 }
 // West grandstand with alternating ochre and mint painted sections.
 hull(-49.02,0,7.1,128,3.41,'操场西看台')
 for(let i=0;i<9;i++)for(let j=-4;j<=4;j++){
  const c=j%2?0x9abe78:0xb55341
  b(-45.85-i*.79,.18+i*.168,j*14.3,.8,.36+i*.336,14.23,c)
  b(-45.45-i*.79,.35+i*.336,j*14.3,.085,.073,14.28,0xe5cfb0)
 }
 b(-49.74,6.61,0,9.38,.28,33,0x70b0d5)
 for(let t=-16;t<=16;t+=4){
  b(-52.36,4.76,t,.183,3.8,.21,0xd1d8cc)
  tube([-52.39,5.15,t],[-47.3,6.58,t],.072,ivory)
 }
 for(let k=-13;k<=13;k++)tree(46,k*5)
 for(let s of [-1,1])for(let j=0;j<2;j++){
  const v=s*(40+j*16.7)
  b(44.8,1.22,v,.079,.07,32,green)
  b(44.8,2.45,v,.079,.07,32,green)
  block(44.8,v-16,44.8,v+16,.07,2.4)
  for(let k=-16;k<=16;k+=4)b(44.8,1.25,v+k,.084,2.5,.083,green)
 }
 for(let k of [-1,1])for(let j=0;j<4;j++){
  const v=k*(5+j*4.8)
  b(49,.87,v,1.53,.11,2.73,0x44688c)
  b(49,1.025,v,1.84,.32,.044,dark)
  for(let t of [-1,1])b(49,.443,v+t*.85,1.37,.87,.06,0x4f5a59)
  block(49,v-1,49,v+1,.68,1.11)
 }
 const c=pix(902,409)
 c.field(0,0,54,70,'#659c91')
 c.p(0,.043,0,54,70,0xb87556,'walk')
 for(let j of [-1,0,1])for(let s of [-1,1]){
  let x=j*17.07,z=s*16.7
  c.p(x,.061,z,15.51,29.77,0x57998f,'walk')
  const stripe=(u,v,w,d,r=0)=>c.p(x+u,.095,z+v,w,d,white,'paint',r)
  stripe(0,0,15,.11)
  for(let k of [-1,1]){
   stripe(0,k*14,15,.115);stripe(7.5*k,0,.11,28)
   c.p(x,.078,z+k*11.1,4.9,5.8,0xbb6544)
   stripe(0,8.2*k,4.9,.117)
   for(let a of [-1,1])stripe(2.45*a,k*11.1,.11,5.8)
   for(let i=0;i<32;i++){
    const r=i*PI/32
    stripe(cos(r)*6.72,k*(12.3-sin(r)*6.72),.68,.1,-k*r+PI/2)
    for(let t of [0,k*8.2])stripe(cos(r*2)*1.8,t+sin(r*2)*1.8,.37,.094,2*r+PI/2)
   }
   c.block(x,z+15*k,x,z+15*k,.21,3.6)
   c.b(x,1.58,z+k*15,.217,3.16,.2,green)
   c.b(x,3.4,z+k*13,1.86,1.12,.12,ivory)
   c.b(x,3.19,z+k*14,.15,.14,2,green)
   for(let i=0;i<12;i++)c.b(x+.23*cos(i*PI/6),3.1,z+k*12.74+.23*sin(i*PI/6),.13,.047,.05,0xbd3716,'detail',i*PI/6+PI/2)
  }
 }
}
function randGarden(i){return ((i*9137+878)%2909)/2909}
function garden(){
 const m=pix(474,373),{spot,tube,p,point,b,block,tree}=m
 spot('沐春园',0,0,PI,16.8,.276,2.45,12,4,-2.86)
 m.field(0,0,52,58,'#608658')
 p(0,.024,0,52,58,0xd4e0ae,'lawn')
 p(11,.03,0,34,4.31,ivory,'paving')
 p(0,.031,0,3.72,58,ivory,'paving')
 p(0,.067,0,11,11,white,'paving')
 for(let k=0;k<6;k++){
  const a=k*PI/3
  const u=2.26*cos(a),v=2.26*sin(a)
  const u1=2.26*cos(a+PI/3),v1=2.26*sin(a+PI/3)
  tube([u,3.1,v],[u1,3.1,v1],.118,0x6e3b33,5)
  tube([u,2.64,v],[u+(u1-u)*.23,3.11,v+(v1-v)*.23],.076,0x744335,5)
  tube([u1,2.64,v1],[u1-(u1-u)*.23,3.11,v1-(v1-v)*.23],.076,0x744335,5)
  tube([u,0,v],[u,.29,v],.227,0xd4cbb2,8)
  tube([u,3.17,v],[u,3.32,v],.25,0x8d4c3c,6)
  if(k!==0&&k!==5){
   tube([u,.48,v],[u1,.48,v1],.108,0x594335,5)
   tube([u,.89,v],[u1,.89,v1],.052,0x713e34,5)
   block(u,v,u1,v1,.11,.91)
   for(let j=1;j<9;j++){
    const x=u+(u1-u)*j/9,z=v+(v1-v)*j/9
    tube([x,.5,z],[x,.9,z],.027,0x713e34,4)
   }
  }
  tube([u,0,v],[u,3.72,v],.157,0x713e34,8)
  block(u,v,u,v,.16,3.79)
  for(let t of [0,1]){
   const y=3.6+t*1.42,r=t?2.1:3.38
   const e=(i,h,r)=>point(r*cos(i),h,r*sin(i))
   for(let j=0;j<8&&render;j++){
    const q=a+j*PI/24,l=q+PI/24
    const tilt=s=>y+.45*((s-4)/4)**2
    quad('solid',e(q,tilt(j),r),e(l,tilt(j+1),r),e(l,y+1.3,.73),e(q,y+1.3,.73),0xa04c3c)
    tube([r*cos(q),tilt(j)+.02,r*sin(q)],[.73*cos(q),y+1.34,.73*sin(q)],.043,0x753429,4)
   }
  }
 }
 for(let i=0;i<3;i++)b(0,.082-i*.022,0,5.33+i*.43,.16-i*.041,5.33+i*.43,0xd1c8b7)
 for(let s of [-1,1])for(let i=0;i<16;i++){
  const u=5+randGarden(i)*12,v=s*(4+4.76*randGarden(i+13))
  const h=.81+randGarden(i+3)*.63,c=i%4?0x567340:0x7b4744
  if(!render)oldGardenBushes.push([...m.q(u,v),h,i%4?7:11])
  if(cityWide)continue
  tube([u,0,v],[u,h,v],.87,c,7,.59)
  tube([u,h,v],[u,h+.26,v],.59,c,7,.01)
 }
 tube([0,4.5,0],[0,6.45,0],1.41,0x7e3b33,6,.07)
 tube([0,6.43,0],[0,7.03,0],.184,bronze,6,.08)
 for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
  if(i*i+j*j<3||i===0||j===0||i<0&&j>=2)continue
  tree(6.68*i+1.02*sin(i*j),7.29*j+.73*cos(i+j),(i+j)%3?'park':'bloom')
 }
 for(let j=-3;j<=3;j++)for(let i of [-1,1]){
  b(i*1.8,1.69,-18.2+j*2,.18,3.38,.21,ivory)
  block(i*1.8,-18.2+j*2,i*1.8,-18.2+j*2,.15,3.42)
  b(0,3.41,-18.2+j*2,4.87,.23,.23,ivory)
 }
 for(let s of [-1,1])b(s*1.8,3.25,-18.2,.21,.24,14,ivory)
 const pond=m.rect(-13,17,16,10)
 if(render)poly(cityWide?'nhPond':'solid',[pond],.086,0x57817a)
 else fields.push([pond,'#457f83'])
 for(let i=-6;i<=6;i++){
  const u=-13+i*1.2,y=.29+.65*cos(i*PI/14)
  b(u,.5*y,17,1.21,y,2.76,0xaba694)
  for(let k of [-1,1]){
   b(u,.51+y,17+1.31*k,.114,1.02,.15,0x945641)
   b(u,1.06+y,17+k*1.31,1.23,.09,.117,0x8f5346)
  }
 }
 for(const [u,v,w,d] of [[626,460,60,12],[710,460,33,14],[721,681,27,11],[647,683,16,15],[792,555,8,21]]){
  const f=pix(u,v)
  f.p(0,.037,0,w,d,0xd8dfb1,'lawn')
  f.field(0,0,w,d,'#5b8658')
  for(let k=3.4;k<w;k+=6.5)f.tree(k-w/2,-d*.28,'bloom')
 }
 const q=pix(551,727)
 q.b(0,1.54,0,6.89,2.68,.25,0xb7aa99)
 q.b(0,2.935,.28,7.28,.18,1.57,0xcabeac)
 q.board(0,.63,.139,6.55,2.14,study)
 q.block(-3.45,0,3.45,0,.15,3,'wall')
}
assemble()
// Pixel-aligned footways, hedge borders and lawn islands. Keep both gate approaches clear.
function walkways(){
 let seed=75557
 const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const rows=[
  [540,767,559,320,8.7],[814,695,838,300,9.5],[545,566,814,577,6.3],
  [547,638,812,649,5.8],[565,450,800,468,4.2],[423,256,805,277,5.2],
  [555,198,548,331,4.6],[689,211,683,329,4.2],[527,745,800,762,5.6],
  [669,778,674,636,8.3],[348,747,516,760,5.8],[844,500,931,504,4.4]
 ]
 for(let [i,[u,v,s,t,w]] of rows.entries()){
  let [x,z]=cp(u,v),[X,Z]=cp(s,t),a=atan2(Z-z,X-x),d=hypot(X-x,Z-z)
  const r=frame((x+X)/2,(z+Z)/2,a)
  if(!render)oldWalks.push([[x,z],[X,Z],.004+i*.0006])
  r.p(0,.004+i*.0006,0,d,w,0xadb0af,i===1?'road':'paving')
  if(i===0||i===1||i===9){
   for(let k of [-1,1])r.p(0,.014, k*(w*.5-.12),d,.15,0xeee2c7)
   for(let j=5;j<d-2;j+=20){
    let l=j-d/2,side=i===0?1:-1,o=side*(w/2+.86)
    if(i===0&&j<42||i===1&&j<42||i===9&&j<11)continue
    r.tube([l,.045,o],[l,4.13,o],.066,0x526263,6,.052)
    r.b(l,4.09,o,.24,.089,1.282,dark)
    r.b(l,4.02,o,.19,.067,1.2,0xfbf1d1,'glow')
    if(!render)oldPathLights.push([...r.q(l,o),4.02,11,1.07])
    r.block(l,o,l,o,.094,4.16)
   }
  }
 }
 const lawns=[
  [568,761,34,12],[756,769,32,10],[616,656,10,8],[753,660,22,6],[590,550,22,5.2],
  [725,554,45,4.4],[628,573,45,4],[740,582,43,4.5],
  [574,477,9,17],[774,482,16,16],[507,371,7,42],[508,447,9,14],
  [902,532,46,23],[885,579,32,10],[891,305,46,20],[846,600,7,8],
  [573,329,8,7],[633,328,16,5],[464,314,22,5],[500,201,42,5],
  [613,210,40,5],[747,222,41,5],[463,751,38,9],[363,747,29,12],[419,759,14,12]
 ]
 // Drop plants near masonry and paths, including the shared stop positions.
 const safe=(x,z)=>{
  const gap=(p,r)=>hypot(p[0]-x,p[1]-z)<r
  if(spots.some(s=>gap(s.walk,2.1)||gap(s.view,3.6)))return false
  if(trees.some(([,u,v])=>gap([u,v],3.8)))return false
  if(buildings.some(([poly])=>x>Math.min(...poly.map(p=>p[0]))-1.3&&x<Math.max(...poly.map(p=>p[0]))+1.3&&z>Math.min(...poly.map(p=>p[1]))-1.3&&z<Math.max(...poly.map(p=>p[1]))+1.3))return false
  return true
 }
 for(let [idx,[u,v,w,d]] of lawns.entries()){
  const r=pix(u,v)
  r.field(0,0,w,d,'#729366')
  r.p(0,.024,0,w,d,0xc2debd,'lawn')
  for(let k of [-1,1]){
   r.b(0,.054,k*d/2,w,.174,.19,0xc7b6ac,'detail')
   r.b(w/2*k,.054,0,.18,.17,d,0xc7b6ac,'detail')
  }
  for(let j=-w/2+1;j<=w/2-.5;j+=1.39){
   const v=d/2-.72
   const h=.4+rand()*.2
   r.b(j,h/2,v,1.42,h,1,[0x537439,0x65813b,0x527348][Math.floor(rand()*3)],'detail')
   if(rand()<.7)r.b(j+.15,h+.011,v-.05,.65,.118,.56,[0xec9c87,0xce7678,0xeccb93][idx%3],'detail')
  }
  if(render)continue
  for(let i=2.7;i<w-.9;i+=6.5)for(let j=1.8;j<d-1.2;j+=6.4){
   const x=i-w/2,z=j-d/2
   if(safe(...r.q(x,z)))r.tree(x,z,idx%4===2?'bloom':'tree')
  }
 }
 for(let [u,v,s,t]of [[562,417,560,348],[804,475,793,619],[570,632,782,642],[463,780,355,772],[833,352,825,571],[358,710,342,717]]){
  const [x,z]=cp(u,v),[X,Z]=cp(s,t),n=Math.ceil(hypot(X-x,Z-z)/7.4)
  if(!render)for(let i=0;i<n;i++){
   const u=x+(X-x)*i/n,v=z+(Z-z)*i/n
   if(safe(u,v))trees.push(['tree',u,v])
  }
 }
 for(const s of [-1,1]){
  const g=frame(1527.1,-119.9,PI+.056)
  g.b(s*10,1.01,4.1,.39,2.02,7.71,0xd4c1a8)
  g.b(s*10,2.04,4.1,.45,.138,7.73,0x645445)
  g.block(s*10,1,s*10,7.88,.21,2.1,'wall')
  const f=frame(1423.2,175.1,.057)
  f.b(24.2*s,1.01,1.72,1.21,2.02,5.89,0xd4caba)
  f.block(s*24.25,-.99,s*24.25,4.66,.58,2.03,'wall')
  f.b(24.2*s,2.04,1.72,1.28,.168,5.89,dark)
 }
}
