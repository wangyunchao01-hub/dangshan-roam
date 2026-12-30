import {fountain} from './fountain.js'
import {attachExteriors} from './blender-exteriors.js'
import {separate} from './geom.js'
import {attachHall} from './blender-hall.js'
import * as T from 'three'
import {patch,box,eachLine,wall,poly,quad,move,cos,sin,PI,pole,tex,hypot,atan2} from './geom.js'
import {aprons,greenBeds,gardens,pearRow,px,oval,polar,flower,petals,pool,bridges,neighbours,stationPoint as rail,station,square} from './landmark-plan.js'
import {fences} from './school-links.js'
import {waterfall,natureMaterials} from './landmark-nature.js'

const steel=0x465664,ivory=0xefe9db,champagne=0xc8ac7c,dark=0x243844
const at=([x,z],h)=>[x,h,z]
function facade(g,w,h,lit=false){
 const gradient=g.createLinearGradient(0,0,0,h)
 for(const [r,c] of [[0,'#2b3840'],[.14,'#879cac'],[.45,'#627d8a'],[.85,'#23424b'],[1,'#132633']])gradient.addColorStop(r,c)
 g.fillStyle=lit?'#080d14':gradient;g.fillRect(0,0,w,h)
 for(let i=0;i<16;i++){
  const x=w*i/16
  g.fillStyle=lit?['#231c18','#c88c50','#a97e53','#fff5cb','#243749'][i*7%5]:['#7b9a9f54','#081f2c40','#37505040'][i%3]
  g.fillRect(x,44,64,h-66)
  g.fillStyle=lit?'#08121d':'#263442';g.fillRect(x,0,5,h)
  g.fillStyle=lit?'#ffda83':'#dce7df';g.fillRect(x+6,39,57,5)
  if(!lit){g.fillStyle='#aec3c6';g.fillRect(x+2,0,1,h)}
 }
 g.fillStyle='#18212c'
 for(const y of [15,68,186,238])g.fillRect(0,y,w,6)
 if(!lit)for(let i=0;i<7;i++){
  g.fillStyle='#d4faff13';g.beginPath();g.moveTo(i*182,0);g.lineTo(i*182+141,0)
  g.lineTo(i*182-17,h);g.lineTo(i*182-126,h);g.fill()
 }
}
export function materials(){
 const glass=tex(1024,256,facade),light=tex(1024,256,(g,w,h)=>facade(g,w,h,true))
 const metal=tex(256,256,(g,w,h)=>{
  g.fillStyle='#bbbcb7';g.fillRect(0,0,w,h)
  for(let i=0;i<256;i+=16){
   g.fillStyle='#e9e6da';g.fillRect(i,0,1.8,256)
   g.fillStyle='#585b5c';g.fillRect(i+2.5,0,1.8,256)
  }
 })
 const red=tex(2048,300,(g,w,h)=>{
  g.textAlign='center';g.fillStyle='#bf1226';g.font='bold 278px "STKaiti","Songti SC",serif'
  for(const [i,c]of [...'砀山南站'].entries())g.fillText(c,257+i*511,251,402)
 },false)
 return {atrium:new T.MeshPhongMaterial({color:0x527480,emissive:0xf3a951,emissiveIntensity:.035,side:T.DoubleSide,specular:0xd5e9fc,shininess:65}),
  petalGlass:new T.MeshPhongMaterial({map:glass,emissive:0xffdfbc,emissiveMap:light,emissiveIntensity:.04,side:T.DoubleSide,specular:0x8295a7,shininess:60}),
  canopyMetal:new T.MeshPhongMaterial({map:metal,vertexColors:true,side:T.DoubleSide,specular:0xb0a48e,shininess:32}),
  rimLight:new T.MeshLambertMaterial({color:champagne,side:T.DoubleSide,emissive:0xffbe63}),
  railText:new T.MeshBasicMaterial({map:red,alphaTest:.35,side:T.DoubleSide}),
  sitePond:new T.MeshLambertMaterial({color:0x426d70,side:T.DoubleSide}),
  ...natureMaterials()}
}
// A continuous ring of fascia between two sampled closed contours.
function skin(a,b,h,y,c,m='build',period=12){
 let u=0
 for(let i=0;i<a.length;i++){
  const k=(i+1)%a.length
  const v=u+hypot(a[k][0]-a[i][0],a[k][1]-a[i][1])/period
  quad(m,at(a[i],h),at(a[k],h),at(b[k],y),at(b[i],y),c,[u,0,v,1]);u=v
 }
}
function terrace(p,h,y,c,m){skin(p,p,h,y,c,m);poly('roof',[p],y,c,5)}
function band(p,q,h,c,m='build'){skin(p,q,h,h,c,m)}
function flowerHall(){
 for(const {ring,l,a,point} of petals){
  const lower=ring(.916),upper=ring(.946),lip=ring(.998),nose=ring(1.014)
  terrace(ring(.94),-.22,.48,0x6b645a)
  skin(ring(.936),ring(.948),.33,.34,0xd5c1a4,'rimLight')
  // Recessed metal mullions at the entrances and along the two gallery floors.
  for(const s of [-1,1])for(let j=0;j<6;j++){
   const [x,z]=polar(a,15.5+j*1.7,s*14.4)
   box(x,3.12,z,.145,5.75,.29,champagne,a)
  }
  for(const [contour,y,h] of [[lower,.45,5.75],[upper,7.25,4.42],[upper,11.73,4.08]]){
   skin(contour,contour,y,y+h,0xffffff,'petalGlass',27)
   for(let i=0;i<64;i+=2){
    const [x,z]=contour[i]
    box(x,y+h*.5,z,.18,h,.18,steel)
   }
  }
  for(const [y,t] of [[6.25,.965],[15.79,1.012]]){
   const outer=ring(t),inside=ring(t-.037)
   skin(ring(.91),outer,y-.07,y+.12,0x887663)
   skin(outer,outer,y+.12,y+.73,0xc8b9a5)
   skin(outer,outer,y+.73,y+.94,ivory,'rimLight')
   band(outer,inside,y+.94,0x716d68)
   skin(inside,inside,y+.94,y+1.1,dark)
   band(inside,ring(.89),y+1.09,0x6f7175)
  }
  skin(ring(.955),ring(.955),11.54,11.95,dark)
  skin(ring(.95),ring(.95),8.28,8.45,ivory)
  // The upper roof has three offsets, an inset strip of dark glass
  // and a raised lantern with transverse daylights.
  skin(nose,lip,16.7,17.26,0xe0d6c2,'rimLight')
  skin(ring(.967),ring(.967),6.35,6.94,ivory,'rimLight')
  skin(lip,ring(.93),17.26,17.54,0xf3efdc,'canopyMetal')
  skin(ring(.93),ring(.83),17.54,17.61,0xa49982,'canopyMetal')
  skin(ring(.83),ring(.72,1.2),17.61,18.03,0xf8e9d7,'canopyMetal')
  skin(ring(.72,1.2),ring(.655,1.2),18.03,18.57,ivory,'rimLight')
  skin(ring(.655,1.2),ring(.655,1.2),18.57,19.85,steel,'petalGlass',18)
  terrace(ring(.687,1.2),19.85,20.33,0xd7cebd,'rimLight')
  skin(ring(.687,1.2),ring(.59,1.2),20.33,20.81,ivory,'canopyMetal')
  poly('roof',[ring(.59,1.2)],20.81,0xb2aca2)
  for(let i=0;i<64;i+=2){
   const [x,z]=point(i*PI/32,.93),[u,v]=point(i*PI/32,.833)
   pole(x,17.59,z,u,17.67,v,.051,0xd1bea4,4)
  }
  for(let i=-4;i<=4;i++){
   const k=i/5.2,pt=polar(a,l*(.58+k*.245),0),w=20*Math.sqrt(1-k*k)*(1+.21*k)
   box(pt[0],21.02,pt[1],2.73,.52,w,0x536773,a)
   box(pt[0],21.3,pt[1],2.44,.14,w+.22,0x9daaaa,a)
   const [u,v]=move(...pt,a,-1.25)
   box(u,21.41,v,.21,.13,w+.32,ivory,a)
   for(let j=-1;j<=1;j++){
    const [m,n]=move(...pt,a,0,j*w*.26)
    box(m,21.41,n,2.58,.1,.09,steel,a)
   }
  }
  for(const j of [-1,1]){
   const [x,z]=polar(a,l*.55,j*22)
   box(x,5.8,z,13.25,.3,3.6,0x8f8981,a)
  }
 }
 for(let i=0;i<10;i++){
  const r=17*Math.cos(i*.146),q=17*Math.cos((i+1)*.146)
  const y=15.8+4.8*Math.sin(i*.146),h=15.8+4.8*Math.sin((i+1)*.146)
  const p=oval(...flower,0,r,r,40),next=oval(...flower,0,q,q,40)
  skin(p,next,y,h,0x6f948e,'atrium',30)
  for(let j=0;j<40;j+=2)pole(...at(p[j],y),...at(next[j],h),.117,ivory)
 }
 terrace(oval(...flower,0,2,2),20,20.68,champagne)
}
function ribbon(points,width,m,y,color){
 eachLine(points,(x,z,u,v,a,len)=>patch(m,(x+u)/2,y,(z+v)/2,len+.25,width,a,color,[0,0,len/6,width/6]),false)
}
function squareDetails(){
 // Ground outside the garden is a stone apron or an access court.
 for(const [i,p] of aprons.entries())poly('paving',[p],-.018+i*.00022,i===0?0xf2e4cf:0xd9d3c8,5.3)
 for(const p of greenBeds)poly('lawn',[p],-.009,0xaeb77c,6)
 for(const [i,p] of gardens.entries())ribbon(p,i<2?5.1:3.05,'paving',.011+i*.00046,0xe1dace)
 const tile=(u,v,w,h,c,y=.021,a=.11)=>{
  const [x,z]=px(u,v);patch('paint',x,y,z,w,h,a,c)
 }
 // North terrace. Dark joints border the three inlaid panels, with
 // flanking squares and rectangular bands in the matching fan pavement.
 const at=(u,v)=>[642+u-.11*(v-253),v+.11*u]
 for(let i=0;i<3;i++){
  const [u,v]=at(0,326+i*63)
  for(const [k,w,h,c]of [[0,26,31,0xa0968e],[1,24.3,29.6,0xe7daca],[2,21.7,26.3,0xbaac97],[3,20.3,25,0xe6d7be]])
   tile(u,v,w,h,c,.015+.004*k)
  for(let j=0;j<5;j++){
   const a=j*PI*.4-PI*.5
   const p=oval(...px(u+8*cos(a),v+8*sin(a)),a,3.85,1.88,22)
   poly('paint',[p],.032,0xcbb796,4)
  }
 }
 for(let j=0;j<12;j++)for(const k of [-1,1]){
  const [u,v]=at(k*60,302+j*13.7)
  tile(u,v,5.6,5.4,0xab9e8f,.027)
  tile(u,v,4.7,4.5,0xe6d9bf,.032)
  const w=32-Math.max(0,j-6)*3.6
  const [a,b]=at(k*(76+w*.933),287+j*14.3)
  tile(a,b,w,1.35,0x9d9991,.024)
 }
 for(const [u,v]of [[449,302],[802,354]]){
  for(let i=-2;i<3;i++)for(let j=-4;j<5;j++){
   if((i+j)%2)continue
   tile(u+9*i-j,v+9*j+i,4.6,4.6,0xb1a291)
  }
 }
 for(const [u,v]of [[328,559],[853,633],[545,877],[411,395],[807,449]]){
  for(let i=0;i<3;i++)poly('paving',[oval(...px(u,v),.11,9-i*1.1,9-i*1.1)],.027+i*.004,[0xae9884,0xded2bb,0xf1e4cf][i],4)
 }
 // Axis across the boulevard and the wide civic forecourt to the north.
 ribbon([px(641,158),px(672,-54)],47,'paving',.014,0xeddcc5)
 for(let j=0;j<4;j++){
  const [x,z]=px(649+j*4,111-j*46)
  patch('paving',x,.023,z,64,10,.11,0xe1d7c9)
 }
 for(const [u,v]of [[470,186],[836,227]]){
  const [x,z]=px(u,v)
  patch('paint',x,.045,z,99,2.32,.11,0xcac2b2)
  patch('lawn',x,.053,z,98,1.89,.11,0x788544,[0,0,21,1])
 }
}
function buildSquare(){
 squareDetails()
 const outer=oval(...px(594,636),.11,120,98,128)
 poly('paving',[outer],.013,0xd3c2a8,4)
 poly('sitePond',[pool],.042,0xffffff)
 skin(pool,pool,.025,.22,ivory)
 const pond=square.plan.fields[1][0]
 poly('sitePond',[pond],.042,0xffffff)
 ribbon(bridges[0].slice(0,2),bridges[0][2],'paving',.078,0xfff0d8)
 for(let i=-16;i<=16;i++){
  const [x,z]=move(...px(642,206),.11,0,i*1.09)
  patch('paint',x,.046,z,7.54,.56,.11,0xfff8ed)
 }
 const rim=oval(...px(594,636),.11,111.3,89.3,128)
 skin(pool,rim,.21,.32,ivory,'rimLight')
 for(let i=0;i<128;i++){
  const [x,z]=rim[i],[u,v]=outer[i],a=atan2(v-z,u-x)
  if(i%2===0)patch('paint',(x+u)/2,.051,(z+v)/2,7.4,.09,a,0xbda987)
  if(i%4===0){
   box(u,.43,v,.34,.85,.34,dark,a)
   box(u,.82,v,.38,.25,.38,ivory,a,'rimLight')
  }
 }
 for(const [u,v] of pearRow){
  box(u,.24,v,2.6,.43,2.6,0xc1ad8e,.11)
  box(u,.51,v,1.51,.14,1.51,0x9a866e,.11)
 }
 for(const [,end,width] of bridges.slice(1)){
  const a=atan2(end[1]-flower[1],end[0]-flower[0]),d=hypot(end[0]-flower[0],end[1]-flower[1])
  ribbon([flower,end],width,'paving',.087,0xfaf2df)
  for(const k of [-1,1])ribbon([polar(a,7,k*2.8),polar(a,d,k*2.8)],.14,'paint',.1,0xb0a38a)
 }
 ribbon([px(280,837),px(860,901)],8.4,'road',.008,0xfff8f1)
 // Civic building and flanking residential silhouettes.
 for(const {p,w,d,h} of neighbours){
  const [x,z]=p
  box(x,h*.5,z,w,h,d,0xc7b89d,.11,'build')
  for(const side of [-1,1]){
   const f=.11+(side>0?0:PI),[u,v]=move(x,z,f,0,d/2+.06)
   wall('petalGlass',u,v,f,w*.94,.8,h-1.2,0xffffff,[0,0,w/18,h/3.6])
   const [m,n]=move(x,z,f,w/2+.08)
   wall('petalGlass',m,n,f-PI/2,d*.83,.9,h-1.5,0xffffff,[0,0,d/18,h/3.6])
   for(let y=4;y<h;y+=4){
    box(m,y,n,.41,.55,d*.92,0xb6ab98,f)
    box(u,y,v,w*.97,.4,.44,0xab9e8d,f)
   }
   for(let i=0;i<w;i+=6.4){
    const [b,c]=move(u,v,f,i-w/2,.2)
    box(b,h/2,c,1.08,h+.9,.98,0xd2c6ad,f)
   }
  }
  if(w>200){
   const [m,n]=move(x,z,.11,6,17.9)
   box(m,10,n,68,20,5,0x807d76,.11)
   wall('petalGlass',...move(m,n,.11,0,2.56),.11,58,.3,18.2,0xffffff,[0,0,4,3])
   for(let j=-4;j<=4;j++){
    const [r,s]=move(m,n,.11,j*7.5,3.3)
    box(r,10,s,1.3,20,1.7,ivory,.11)
   }
   box(m,20,n,75,1.03,11,ivory,.11)
  }
  box(x,h+.35,z,w+1,1.09,d+1,0xe4ded3,.11)
  box(x,h+1.82,z,w*.49,2.8,d*.71,0xb9afa2,.11)
  for(const side of [-1,1]){
   const [m,n]=move(x,z,.11,0,side*d*.49)
   box(m,h+1.3,n,w+.8,.93,.55,0xaea496,.11)
   const [u,v]=move(x,z,.11,side*w*.49)
   box(u,h+1.3,v,.56,.94,d,0xaea496,.11)
   const [r,s]=move(x,z,.11,side*w*.33,-d*.12)
   box(r,h+1.67,s,4.7,2.05,4.25,0x8f8c85,.11)
   box(r,h+2.78,s,5.3,.28,4.8,0xe0d9cb,.11)
  }
 }
}
export function buildStation(refitting=false){
 const a=.738
 const beam=(u,v,h,w,t,b,c,m='build')=>{const [x,z]=rail(u,v);box(x,h,z,w,t,b,c,a,m)}
 const facade=(m,u,v,h,w,t,n)=>wall(m,...rail(u,v),a+PI,w,h,t,0xffffff,[0,0,n,1])
 beam(0,0,5.85,141,11.7,36,0xc7bebb)
 beam(0,0,12.69,91,3.5,36,0x35444e)
 if(!refitting)for(let k=0;k<18;k++)beam(0,0,14.39+k*.18,96-.86*k,.211,40-k*1.64,k?0x47525e:ivory)
 for(let i=-4;i<=4;i++)beam(i*2,-7,18.32,.11,3.01,.12,0x5c5051)
 facade('railText',0,-7.19,17.64,23,3.9,1)
 beam(0,-18.43,10.78,143,2.4,1.36,0xe4dfda)
 beam(0,-18.47,12.04,146,.43,2.76,ivory)
 facade('petalGlass',0,-18.24,.16,78,9.38,4.5)
 facade('petalGlass',0,-18.29,12.27,84,1.81,5)
 for(let u=-36;u<=36;u+=12)if(u)beam(u,-19.17,4.82,2.56,9.67,2.03,0xe4ded8)
 for(const s of [-1,1]){
  facade('petalGlass',s*55,-18.22,.21,26,4.32,1.71)
  if(!refitting)for(let j=0;j<7;j++)beam(s*(43+j*2.47),-18.09,7.37,1.31,3.42,.21,dark)
  for(let j=0;j<=3;j++){
   const z=-22-j*1.25
   beam(s*13,z,.19,1,.4,1.3,ivory)
   beam(s*(42+j*7),-14,12.27,4,.43,4,steel)
  }
 }
 beam(0,-21,5.4,20,.33,6.1,dark)
 beam(0,-24.13,5.51,20,.12,.1,ivory,'rimLight')
 for(let k=0;k<6;k++)beam(0,-18-k*.94,.069,22,.134,1.01,k%2?0xa09c9b:0xdddad6)
 for(let k=-3;k<=3;k++)beam(k*3.86,-20.62,2.22,.146,4.45,.23,steel)
 for(const k of [-1,1])for(let i=0;i<5;i++){
  const v=-51-23*i
  beam(k*20,v,5,.29,10,.29,ivory);beam(k*20,v,10,4,.23,1.6,0xfef3c8,'rimLight')
  beam(k*20,v,4.6,.35,4,.35,0x21728f)
  beam(k*20,v,8,3,.17,.2,ivory)
  beam(k*67,v,.35,9,.68,11,0x596937)
 }
 for(const k of [-1,1]){
  for(let i=0;i<6;i++){
   const v=-64-16*i
   for(const u of [27,43,55]){
    beam(k*u,v,.13,3.4,.25,3.4,0x71665d)
    beam(k*u,v,.27,3.1,.08,3.1,0x617941)
   }
   beam(k*16.3,v,.17,4,.29,14.6,0xaf9f86)
   beam(k*16.3,v,.53,3.7,.57,14.28,0x556835)
  }
  for(let j=0;j<11;j++)beam(k*(28+j*.94),-48,.042,.46,.04,10.8,ivory)
  beam(k*40,-100,.007,4.77,.03,98,0xbd8e83)
  beam(k*62,-93,.014,3.6,.03,82,0xe6b2a1)
 }
 for(let k=0;k<3;k++){
  beam(0,36+k*12,4.82,423,.51,10.3,0xd5d3cc)
  beam(0,36+k*12,.51,426,1.05,9,0x8a8e91)
  for(let u=-200;u<205;u+=15)beam(u,36+k*12,2.56,.39,5.1,.38,0x807e75)
  for(const s of [-1,1])beam(0,41.6+k*12+s*.52,.18,448,.32,.11,0x645f5a)
 }
}
// Distant, non-interactive silhouettes. Hide them in the regional plan so
// they cannot be mistaken for mapped streets or enterable neighbourhoods.
function backdrop(){
 // Stay above the regional base plane at grazing angles, outside the site.
 for(const [l,t,r,b] of [[-100,-3000,2880,-2020],[-100,-2020,960,-1245],[1730,-2020,2880,-1245]]){
  patch('lawn',(l+r)/2,.14,(t+b)/2,r-l,b-t,0,0xb4c18b,[0,0,(r-l)/6,(b-t)/6])
 }
 // Fill the otherwise visible map-coloured gap towards the old town.
 // The infill is above the regional map but below all mapped land and links.
 for(const [l,t,r,b] of [[-100,-1245,2880,-784],[1188,-784,1790,-466]]){
  patch('paving',(l+r)*.5,-.082,(t+b)*.5,r-l,b-t,0,0xc8baa7,[0,0,(r-l)/7,(b-t)/7])
 }
 for(let i=0;i<3;i++)for(const k of [-1,1]){
  const [x,z]=move(1115,-1030,.11,k*458,36+i*79)
  patch('road',x,-.057,z,863,9,.11,0xcac6bc,[0,0,145,1.5])
  for(let j=0;j<8;j++){
   const [a,b]=move(1115,-1030,.11,k*(72+j*101),69+i*79)
   if(b< -1010||b> -958&&a<850||b> -895&&a<1060||b> -798&&a>1730)continue
   const h=15+4.2*((j+3*i)%4),w=60+8*(j%3)
   box(a,h*.5-.1,b,w,h,17,0xb4aca2,.11,'build')
   box(a,h+.13,b,w+1.1,.81,18.4,0xbbafa1,.11,'build')
   box(a,h+1.3,b,13,2.2,9,0x9c948b,.11,'build')
   for(const side of [-1,1])
    wall('petalGlass',...move(a,b,.11,0,side*8.57),.11,w*.94,.72,h-2,0xffffff,[0,0,w/21,h/3.5])
  }
 }
 for(let i=-8;i<8;i++){
  const [x,z]=polar(.11,i*166,-445)
  if(Math.abs(i)>3)patch('road',x,.17,z,19,710,.11,0xe1e0db,[0,0,3,122])
 }
 for(let i=0;i<5;i++){
  const [x,z]=polar(.11,0,-892+i*166)
  if(i<1)patch('road',x,.17,z,1920,12,.11,0xe1e0db,[0,0,320,2])
 }
 for(let row=0;row<10;row++)for(let col=-12;col<=12;col++){
  const dx=col*84+(row%2)*18,dz=-825+row*83
  const [x,z]=polar(.11,dx,dz)
  if(z> -2035&&x>916&&x<1784||z> -1130||Math.abs(dx+208)<28)continue
  const tall=dx>145&&dx<560&&dz< -260
  const h=tall?53+26*sin(col*47.24+row*18.42):17+7*sin(col*16+row*22)
  const w=tall?41:63,d=tall?26:16
  patch('solid',x,.19,z,w+15,d+14,.11,0x85826f)
  box(x,h/2,z,w,h,d,row%3===0?0xb3a38d:0xc3bcb0,.11,'build')
  box(x,h+.4,z,w+2,.94,d+2,0xc7bca9,.11,'build')
  for(const k of [-1,1]){
   const [u,v]=move(x,z,.11,0,k*(d/2+.08))
   wall('petalGlass',u,v,.11,w*.9,1.2,h-2.1,0xffffff,[0,0,w/21,h/3.5])
  }
 }
}
export function drawSite(area){
 const {bounds,street}=area
 const hard=area===station||area.key==='jinyue'
 poly(hard?'paving':'lawn',[bounds],-.035,hard?0xe1d9cf:0xc6cd99,6)
 for(const road of street.roads){
  ribbon(road.p,road.w+5.4,'paving',-.006,0xd8d4c5)
  ribbon(road.p,road.w,'road',.008,0xf0ece3)
  ribbon(road.p,.18,'paint',.029,0xf7bf54)
  eachLine(road.p,(x,z,u,v,a,d)=>{
   for(const k of [-1,1]){
    if(area===square)for(let i=25;i<d-18;i+=37){
     const [m,n]=move(x,z,a,i,k*(road.w/2+1.8))
     if(hypot(m-1407,n+1668)<32)continue
     box(m,5.2,n,.18,10.4,.18,steel,a)
     const [r,s]=move(m,n,a,0,-k*1.25)
     box(r,10.28,s,.41,.21,2.67,steel,a)
     box(r,10.08,s,.54,.18,2.75,ivory,a,'rimLight')
    }
    const [m,n]=move(x,z,a,d*.5,k*(road.w/2-.32))
    patch('paint',m,.028,n,d,.112,a,0xf0eee6)
    for(let i=11;i<d-5;i+=11){
     const [p,q]=move(x,z,a,i,k*road.w*.235)
     patch('paint',p,.028,q,3.57,.137,a,ivory)
    }
   }
  },false)
 }
 for(const p of fences[area.key])eachLine(p,(x,z,u,v,a,l)=>box((x+u)/2,.22,(z+v)/2,l,.5,.37,0xafa899,a),false)
 if(area===square)buildSquare()
 if(area===station)separate('SouthStation',buildStation)
}
export function landmarks(scene,mats,begin,finish){
 let updateHall
 const local=materials(),groups=[],distant=new T.Group()
 begin({...mats,...local});backdrop();finish(distant);scene.add(distant)
 for(const area of [square,station,null]){
  const node=new T.Group()
  node.name=area?.name||'梨王阁叠水'
  begin({...mats,...local})
  if(area)drawSite(area);else waterfall()
  const refresh=finish(node)
  if(area===square){
   const far=new T.Group()
   far.name='Lihua_Distant'
   begin({...mats,...local});flowerHall();finish(far)
   node.add(far);updateHall=attachHall(scene,node,far)
  }
  scene.add(node);groups.push({node,refresh,center:area?.center||[-99,-564]})
 }
 const spray=fountain(scene)
 const updateExteriors=attachExteriors(scene,{...mats,...local})
 return (x,z,y,t,n)=>{
  spray(x,z,y,t,n)
  updateExteriors(x,z,y,n)
  updateHall(x,z,y,n)
  local.petalGlass.emissiveIntensity=.034+.97*n
  local.rimLight.emissiveIntensity=.12+3.24*n
  local.atrium.emissiveIntensity=.035+.34*n
  distant.visible=y<370&&hypot(x-flower[0],z-flower[1])<719
  local.cascade.map.offset.y=t*1.31
  for(const {node,refresh,center:[u,v]}of groups){
   node.visible=y>230||hypot(x-u,z-v)<995
   if(node.visible)refresh(x,z,y)
  }
 }
}
