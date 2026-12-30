// 居然之家砀山店 · 人民中路 2–5 号。
// AMap B0KAS5Q79V shows a marketing rendering. It informs the elevation,
// not a surveyed floor count, entrance location, or an exact as-built finish.
import * as THREE from 'three'
import {tex,box,wall,move,quad,poly,PI,atan2,hypot} from './geom.js'
const steel=0x3e4c55,stone=0xe8ded0,white=0xffffff,bronze=0x936a42
function lettering(g,w,h){
 g.font='900 127px "PingFang SC","Microsoft YaHei",sans-serif'
 g.textAlign='center';g.textBaseline='middle';g.fillStyle='#d11b21'
 g.lineWidth=3;g.strokeStyle='#a51217'
 for(let i=0;i<7;i++){
  const x=70+139*i+(i>3?51:0),s='居然之家砀山店'[i]
  g.strokeText(s,x,h/2+5);g.fillText(s,x,h/2+5)
 }
}
function panels(g,w,h){
 const grad=g.createLinearGradient(0,0,w,0)
 for(const [k,c] of [[0,'#916442'],[.42,'#daa16a'],[.68,'#ce9761'],[1,'#9f7048']])grad.addColorStop(k,c)
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 for(let i=0;i<w;i+=16){
  g.fillStyle='#6d442b';g.fillRect(i,0,4,h)
  g.fillStyle='#f2c998';g.fillRect(i+4,0,3,h)
 }
 for(let i=0;i<h;i+=128){g.fillStyle='#8d6849';g.fillRect(0,i,w,2)}
}
// Original poster for the tall illuminated display to the right of the atrium.
function poster(g,w,h){
 let grad=g.createLinearGradient(0,0,w,h)
 grad.addColorStop(0,'#f9f1e5');grad.addColorStop(.72,'#ecc4c9');grad.addColorStop(1,'#bb879c')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 for(let i=0;i<6;i++){
  g.fillStyle=['#fff6ebae','#a6466a96','#80366587','#dc7f9aab','#f7c4becb','#fff0ddcd'][i]
  g.beginPath();g.ellipse(w*(.24+i*.11),h*(.83-i*.051),w*.115,h*(.26-i*.011),-1.04+i*.37,0,PI*2);g.fill()
 }
 g.fillStyle='#633c50';g.textAlign='center';g.font='bold 62px "PingFang SC",sans-serif'
 g.fillText('美 好 家',w/2,142);g.fillRect(w/2-48,184,96,3)
 g.font='bold 22px Arial';g.fillText('L I V I N G',w/2,241)
}
function emblem(g,w,h){
 g.fillStyle='#16345a';g.beginPath();g.arc(w/2,h/2,121,0,2*PI);g.fill()
 g.fillStyle='#edc69b';g.beginPath();g.moveTo(126,9)
 g.bezierCurveTo(137,91,188,151,234,171);g.arc(128,128,114,.39,1.71)
 g.bezierCurveTo(76,164,94,73,126,9);g.fill()
}
export function juranMaterials(){
 const use=(map,e,alphaTest=0)=>new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:map,emissiveIntensity:e,alphaTest})
 return {jrName:use(tex(1024,160,lettering,false),.37,.42),jrPanel:use(tex(512,512,panels),.13),
  jrPoster:use(tex(384,768,poster,false),.31),jrRound:use(tex(256,256,emblem,false),.32,.42)}
}
// Layered pale-metal fins turn the two real corners of the building.
// Build a filleted polyline and extrude a folded profile along its normals.
function ribbons(p){
 const west=p[4],south=p[3],sw=atan2(south[1]-west[1],south[0]-west[0])
 for(const side of [-1,1]){
  const v=side<0?west:south,e=side<0?p[0]:p[2]
  const dir=atan2(e[1]-v[1],e[0]-v[0]),length=side<0?32:27
  const a=move(...v,sw,-side*4.3),b=move(...v,dir,4.3)
  const path=[move(...v,sw,-side*10.35),move(...v,sw,-side*9.77),move(...v,sw,-side*8.96)]
  for(let k=0;k<=9;k++){
   let t=k/9,r=1-t
   path.push([r*r*a[0]+2*r*t*v[0]+t*t*b[0],r*r*a[1]+2*r*t*v[1]+t*t*b[1]])
  }
  path.push(move(...v,dir,length-1.3),move(...v,dir,length-.5),move(...v,dir,length))
  if(side<0)path.reverse()
  const normals=path.map(([x,z],i)=>{
   let pre=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)]
   return atan2(next[1]-pre[1],next[0]-pre[0])
  })
  const at=(i,y,d)=>{
   let n=Math.min(i,path.length-1-i),t=[.13,.73,.975][n]??1
   let [x,z]=move(...path[i],normals[i],0,.4+(d-.4)*t)
   return [x,y,z]
  }
  const layer=(bottom,top,r,s,col,m='build')=>{
   for(let k=0;k<path.length-1;k++)quad(m,at(k,bottom,r),at(k+1,bottom,r),at(k+1,top,s),at(k,top,s),col)
  }
  layer(4.25,23.17,.88,.88,0x766e63)
  for(let j=0;j<10;j++){
   const y=4.25+j*1.9
   layer(y,y+.17,.89,1.91,0xaa8866)
   layer(y+.17,y+1.54,1.91,2.27,j%2?0xe7e1d6:0xf2ede2)
   layer(y+1.54,y+1.67,2.27,2.25,0xffe3a7,'frontGlow')
   layer(y+1.67,y+1.80,2.25,.86,0xc5ad87)
  }
 }
}
export function juran(p){
 const cap=22.8
 poly('paving',[[[11,-89],[159,-90],[161,-15],[13,-16]]],.037,0xe9e2d8,5)
 poly('roof',[p],cap,0xbec4c1)
 for(let i=0;i<p.length;i++){
  const [x,z]=p[i],[u,v]=p[(i+1)%p.length]
  const a=atan2(v-z,u-x)+PI,L=hypot(u-x,v-z),entrance=i===3
  const at=(t,f)=>move((x+u)/2,(z+v)/2,a,t,f)
  const bar=(t,f,y,w,h,d,col,m='build')=>{const [X,Z]=at(t,f);box(X,y,Z,w,h,d,col,a,m)}
  const sheet=(t,f,y,w,h,m,uv=[0,0,1,1])=>wall(m,...at(t,f),a,w,y,h,white,uv)
  bar(0,-.25,11.32,L,22.94,.5,steel)
  sheet(0,.04,.054,L,4.13,'shopGlass',[0,.04,L/23,.49])
  sheet(0,.14,4.11,L,18.54,'jrPanel',[0,0,L/12,1.22])
  bar(0,.4,cap,L+.14,.39,.85,stone,'roof')
  for(const y of [4.2,22.54])bar(0,.48,y,L,.12,.84,0xffe9bc,'frontGlow')
  const cnt=Math.ceil(L/1.77)
  for(let j=0;j<=cnt;j++)bar((j/cnt-.5)*L,.15,2.02,.092,4.15,.22,steel)
  bar(0,.19,2.95,L,.12,.3,bronze)
  if(entrance){
   sheet(0,.27,.08,10.7,22.32,'shopGlass',[0,0,.76,1.9])
   for(let k=-10;k<=10;k++)bar(k*.53,.54,13.49,.172,18.53,.62,0xc39059)
   for(let y of [5.1,9.3,13.45,21.78])bar(0,.67,y,10.7,.135,.39,0xffe1ae,'frontGlow')
   for(let t of [-5.25,5.25])bar(t,.64,13.5,.37,18.54,.78,0xa7723e)
   sheet(0,.96,15.02,5.23,5.23,'jrRound')
   bar(0,1.91,4.19,22.1,.34,4.42,bronze)
   bar(0,4.18,4.24,22.11,.17,.15,0xffe6b7,'frontGlow')
   for(let t of [-10,-6,6,10])bar(t,2.97,2.07,.44,4.11,.44,bronze)
   for(let j=-5;j<=5;j++)bar(j*1.7,.44,1.9,.115,3.95,.22,stone)
   for(let j=0;j<3;j++)bar(0,4.3-j*.8,.09+j*.065,18.7-j*.41,.13,1,0xd9caba)
   continue
  }
  const bays=Math.round(L/6.5)
  for(let k=0;k<bays;k++){
   const t=L*((k+.5)/bays-.5),w=L/bays
   bar(t,.35,3.58,w-.1,1,.55,steel)
   bar(t,.74,3.05,w-.16,.09,.92,bronze)
   bar(t-w/2,.26,1.56,.34,3.1,.74,0xb5a188)
   for(let side of [-1,1])bar(t+side*.15,.32,1.61,.042,.89,.09,stone)
  }
  if(i===2||i===4){
   const south=i===2,t=south?44-L/2:.2,w=south?40:25
   for(let j=-4;j<=4;j++)bar(t+j*w/9,-.45,24.64,.115,3.33,.19,steel)
   bar(t,-.45,24.33,w-.4,.12,.17,steel)
   sheet(t,.22,23.13,w,4.38,'jrName')
   if(south){
    const tx=38.46-L/2
    bar(tx,.56,13.41,22.68,18.56,1.25,stone)
    sheet(tx,1.21,4.85,20.94,17.01,'shopGlass',[0,.04,1.16,1.4])
    for(let b=-5;b<=5;b++)bar(tx+b*1.98,1.36,13.42,.11,17.2,.22,bronze)
    for(let y of [5,9.35,13.6,17.8,21.94])bar(tx,1.36,y,21,.106,.2,bronze)
    sheet(tx+5.19,1.52,5.16,9.42,16.66,'jrPoster')
    for(let side of [-1,1])bar(tx+side*10.63,1.29,13.4,.18,17.4,.21,0xffecd5,'frontGlow')
   }
  }
  for(let j=0;j<=bays;j++){
   const u=j*L/bays
   if(i===2&&u<50||i===4&&L-u<32)continue
   let t=u-L/2
   bar(t,.33,13.4,.29,18.4,.5,0xd6ab77)
   if(j%3===0){
    bar(t,.57,13.4,1.25,18.4,.38,0x835832)
    for(let v of [-.6,.6])bar(t+v,.8,13.4,.1,18.4,.11,0xffe5c1,'frontGlow')
   }
  }
 }
 ribbons(p)
 for(let n of [0,1,2,3]){
  let x=37+n*32
  box(x,23.58,-73,13,1.56,8,0xb9bab5,0,'roof')
  for(let j=-1;j<=1;j++){
   box(x+j*4,24.62,-73,3.44,.75,5.88,stone,0,'roof')
   for(let z of [-74.5,-71.5])box(x+j*4,25.03,z,2.39,.12,2.27,steel,0,'roof')
  }
 }
 for(let k=0;k<6;k++){
  let x=53+14*k
  box(x,23,-47,9.7,.35,15,0x607c86,0,'roof')
  for(let j=-3;j<=3;j++)box(x,23.23,-47+2.33*j,9.77,.16,.19,stone,0,'roof')
 }
}
