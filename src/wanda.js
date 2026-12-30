// Dangshan's north-west corner. Distances are in metres, not a measured elevation.
// Reference: local commerce bureau feature and the 2026 Fuxiao News aerial photograph.
import {cityWide} from './jt-mode.js'
import * as T from 'three'
import data from './data.json'
import {PI,abs,min,max,atan2,sin,cos,hypot,clamp,box,poly,quad,panel,wall,pole,move,tex,patch} from './geom.js'
const W=0xffffff
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const ink=(g,str,x,y,h,c,w,fontName=font)=>{
 g.fillStyle=c;g.font='bold '+h+'px '+fontName;g.textBaseline='middle';g.textAlign='center'
 g.fillText(str,x,y,w)
}
function cladding(g,w,h){
 // Folded, alternating diamond cassettes with contrasting planes and seams.
 g.fillStyle='#698090';g.fillRect(0,0,w,h)
 for(let j=-1;j<6;j++)for(let i=-1;i<4;i++){
  let x=i*256+(j%2?128:0),y=j*128
  let pts=[[x-127,y],[x,y-127],[x+127,y],[x,y+127]]
  let palette=j%2?['#fdfcf8','#c6d2db','#9eacb9','#d4dfe2']:['#bcccd3','#f0f4f1','#c4cfd5','#9eacb6']
  for(let k=0;k<4;k++){
   g.beginPath();g.moveTo(...pts[k]);g.lineTo(...pts[(k+1)%4]);g.lineTo(x,y+4);g.closePath()
   g.fillStyle=palette[k];g.fill();g.strokeStyle='#94a1a94d';g.stroke()
  }
 }
}
function glass(g,w,h){
 let gr=g.createLinearGradient(0,0,0,h)
 for(let [p,c] of [[0,'#507784'],[.19,'#6d8994'],[.42,'#36525e'],[.58,'#213949'],[1,'#344954']])gr.addColorStop(p,c)
 g.fillStyle=gr;g.fillRect(0,0,w,h)
 for(let i=0;i<4;i++){
  let y=i*128
  g.fillStyle='#1c2b34';g.fillRect(0,y,w,18)
  g.fillStyle='#f9e5c2';g.fillRect(0,y+18,w,4)
  for(let j=0;j<10;j++){
   let x=j*53
   g.fillStyle='#eddfbd';g.fillRect(x,y+31,18,3)
   g.fillStyle=['#87acb95e','#b9897760','#f6d4a849','#72abb838'][(j+i)%4];g.fillRect(x+10,y+48,37,60)
   g.fillStyle='#18273099';g.fillRect(x,y+45,8,78)
  }
  g.fillStyle='#ecded783';g.fillRect(0,y+109,w,3)
 }
 for(let j=0;j<6;j++){
  g.fillStyle='#d1ebf719';g.beginPath();g.moveTo(j*171,0);g.lineTo(j*171+73,0);g.lineTo(j*171-150,h);g.lineTo(j*171-200,h);g.fill()
 }
}
function poster(g,w,h){
 g.fillStyle='#103e56';g.fillRect(0,0,w,h)
 let sky=g.createLinearGradient(0,0,0,256)
 sky.addColorStop(0,'#18589c');sky.addColorStop(1,'#65b4bf')
 g.fillStyle=sky;g.fillRect(0,0,512,256)
 for(let i=0;i<35;i++){
  let x=(i*127)%510,y=(i*i*47)%255
  if(x>69&&x<415&&y>40&&y<216)continue
  for(let a=0;a<6;a++){
   let t=PI*a/3
   g.fillStyle='#f8f4df';g.beginPath();g.ellipse(x+cos(t)*10,y+sin(t)*10,11,7,t,0,2*PI);g.fill()
  }
  g.fillStyle='#f4be56';g.beginPath();g.arc(x,y,5,0,2*PI);g.fill()
 }
 ink(g,'梨花映砀山',256,115,72,'#fff8e6',403)
 ink(g,'D A N G S H A N    /    梨 都',256,181,20,'#fff7dc',397)
 for(let j=0;j<4;j++){
  let x=j%2*256+512,y=Math.floor(j/2)*256
  g.fillStyle=['#b93a34','#243d5a','#277b71','#d67630'][j];g.fillRect(x,y,256,256)
  g.fillStyle='#ffffff29';g.beginPath();g.arc(x+165,y+60,127,0,PI*2);g.fill()
  g.strokeStyle='#ffffff96';g.lineWidth=3;g.strokeRect(x+15,y+15,226,226)
  ink(g,['映 画','万达影城','梨 乡','悦 食'][j],x+128,y+117,55,'#ffffff',195)
  ink(g,['F I L M','4 F','D A N G S H A N','F O O D'][j],x+128,y+178,18,'#fff1d2',190)
 }
 for(let j=0;j<2;j++){
  g.fillStyle=j?'#e9e3d3':'#a42523';g.fillRect(0,256+j*128,512,128)
  if(j===0){
   ink(g,'麦当劳',166,320,70,'#fff9ed',245)
   ink(g,'McDonald’s',389,320,32,'#ffdf64',186,'Arial')
  }else ink(g,'梨 花 里',256,452,77,'#7c412a',445)
 }
}
// Original seasonal graphics for the entrance glazing and the plaza directory.
function banners(g,w,h){
 let grad=g.createLinearGradient(0,0,0,h)
 grad.addColorStop(0,'#97302c');grad.addColorStop(.48,'#c75a34');grad.addColorStop(1,'#7c2026')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
 for(let i=0;i<6;i++){
  g.strokeStyle=['#f6bf66','#f2a257','#de713b'][i%3];g.lineWidth=3.5
  g.beginPath()
  for(let x=-10;x<=w+10;x+=3)g.lineTo(x,145+i*13+35*sin(x/80+i*.17)+21*sin(x/43))
  g.stroke()
 }
 g.beginPath();g.moveTo(0,266);g.quadraticCurveTo(117,235,272,31);g.lineWidth=7;g.strokeStyle='#602d31';g.stroke()
 for(let i=0;i<17;i++){
  const x=i*29+6,y=i<10?252-i*22+(i%3-1)*36:79+65*cos(i*4.5)
  let r=10+i%4*4
  for(let j=0;j<5;j++){
   let a=PI*2/5*j
   g.fillStyle='#ffefd1';g.beginPath();g.ellipse(x+r*cos(a),y+r*sin(a),r*.88,r*.61,a,0,2*PI);g.fill()
  }
  g.fillStyle='#f5ac39';g.beginPath();g.arc(x,y,r*.53,0,2*PI);g.fill()
 }
 g.strokeStyle='#451e25';g.lineWidth=3
 for(let j=1;j<9;j++){g.beginPath();g.moveTo(w*j/9,0);g.lineTo(w*j/9,h);g.stroke()}
}
function directory(g,w,h){
 g.fillStyle='#faf4ed';g.fillRect(0,0,w,h)
 g.fillStyle='#b2292e';g.fillRect(0,0,w,206)
 ink(g,'万达广场',128,81,58,'#fff9ef',230)
 ink(g,'WANDA PLAZA',128,147,27,'#ffdeb9',211,'Arial')
 let rows=[['4F','万达影城','餐饮美食'],['3F','儿童娱乐','亲子童装'],['2F','时尚服饰','生活精品'],['1F','珠宝名表','休闲餐饮'],['B1','超市','停车场'],['B2','停车场','P']]
 rows.forEach(([floor,a,b],i)=>{
  let y=210+i*135
  g.fillStyle=i%2?'#e0e5e2':'#f9f4ed';g.fillRect(0,y,w,135)
  ink(g,floor,51,y+68,49,'#af252d',78,'Arial')
  ink(g,a,169,y+45,33,'#203c49',144)
  ink(g,b,169,y+91,30,'#516567',144)
 })
}
function channelLetters(g,w,h){
 g.fillStyle='#de1a28'
 g.lineWidth=10;g.strokeStyle=g.fillStyle
 g.beginPath();g.arc(90,91,66,0,2*PI);g.stroke()
 g.beginPath();g.moveTo(30,110);g.quadraticCurveTo(77,154,150,112);g.stroke()
 g.beginPath();g.moveTo(87,121);g.lineTo(79,54);g.bezierCurveTo(112,47,128,89,91,119);g.stroke()
 ink(g,'万 达 广 场',571,68,116,'#dc1626',752)
 ink(g,'W A N D A    P L A Z A',569,151,42,'#bd1420',725,'Arial')
}
// Hand-drawn fascia and dining room share one texture.
function pizzaGlass(g){
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const disk=(x,y,r,c)=>{g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,PI*2);g.fill()}
 const sky=g.createLinearGradient(0,145,0,512)
 sky.addColorStop(0,'#162936');sky.addColorStop(.44,'#80563e');sky.addColorStop(1,'#19252b')
 rect(0,0,1024,512,sky)
 rect(396,144,232,368,'#24343e')
 for(let x of [99,295,729,925]){
  rect(x-1,144,2,96,'#161e26')
  let light=g.createRadialGradient(x,251,2,x,251,95)
  light.addColorStop(0,'#ffcb79');light.addColorStop(1,'#faa05500')
  rect(x-95,156,190,190,light)
  disk(x,245,13,'#ffe8a2');disk(x,238,27,'#bd632e');rect(x-28,238,56,8,'#ffd27b')
  rect(x-91,355,182,92,'#813e32')
  for(let j=-75;j<=75;j+=15)rect(x+j,359,3,78,'#a85a40')
  rect(x-6,404,12,74,'#33252a');rect(x-73,397,146,8,'#d6a468')
  rect(x-18,366,36,31,'#f2cf96');rect(x-14,371,28,16,'#bf3023')
 }
 g.save();g.transform(1,0,-.48,1,0,0)
 for(let x=120;x<1360;x+=198){
  rect(x,144,63,368,'#b4e2ff18');rect(x+71,144,9,368,'#b4e2ff1e')
 }
 g.restore()
 rect(0,0,1024,144,'#b71f28')
 disk(208,72,50,'#ffefd7');disk(208,72,42,'#d89748');disk(208,72,36,'#ffe8b7')
 for(let [x,y] of [[190,62],[225,58],[209,89]])disk(x,y,9,'#b71f28')
 ink(g,'必 胜 客',434,76,86,'#fff6e6',299)
 ink(g,'Pizza Hut',735,81,69,'#fff6e6',272,'Georgia,serif')
}
export function mallMaterials(){
 let finish=(map,light=0,alpha=0)=>new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,emissive:0xffffff,emissiveMap:map,emissiveIntensity:light,alphaTest:alpha})
 return {
  dining:finish(tex(1024,512,pizzaGlass,false),.50),
  metalTile:finish(tex(512,512,cladding),.08),
  shopGlass:finish(tex(512,512,glass),.15),
  festival:finish(tex(512,256,banners,false),.26),
  directory:finish(tex(256,1024,directory,false),.54),
  ad:finish(tex(1024,512,poster,false),.55),
  redLetters:finish(tex(1024,190,channelLetters,false),.53,.45),
  frontGlow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),
  doorNo:finish(tex(256,128,g=>{
   for(let i=0;i<2;i++){
    g.fillStyle='#b71721';g.beginPath();g.arc(64+128*i,64,62,0,PI*2);g.fill()
    ink(g,String(i+1),64+128*i,69,93,'#ffeeb1',112,'Arial')
   }
  },false),.53,.45)
 }
}
const dark=0x30434d,steel=0x798994,alum=0xc5cdd1,gold=0xefcd8d
const P=data.mall
function edge(i){
 const [x,z]=P[i],[u,v]=P[(i+1)%5],a=atan2(v-z,u-x),L=hypot(u-x,v-z)
 const point=(t,d)=>move(x,z,a,t,-d)
 function bar(t,off,y,w,h,b,c,m='build'){
  let [X,Z]=point(t,off);box(X,y,Z,w,h,b,c,a,m)
 }
 function sign(t,off,y,w,h,m,uv,c=W){
  let [X,Z]=point(t,off);wall(m,X,Z,a+PI,w,y,h,c,uv)
 }
 return {point,bar,sign,L,a}
}
const smooth=t=>(t=clamp(t),t*t*(3-2*t))
function height(i,d,l){
 if(i===0)return 15.7-8.75*(1-smooth(Math.min(d,l-d)/9))
 if(i===1)return 6.4+0.55*(1-smooth((d-1)/14))+5*smooth((d-53)/12)
 // The west glazing rises over the secondary entrance before dropping below the panels.
 if(i===4)return 6.4+0.55*smooth((d-l+15)/13)+5.1*(1-smooth((d-14)/15))+5.9*(smooth((d-30)/11)-smooth((d-63)/10))
 return 6.4
}
function wrap(){
 let path=[]
 for(let i=0;i<P.length;i++){
  let {point,L}=edge(i),next=edge((i+1)%5),r=[9,9,3,2,4][i],t=[9,3,2,4,9][i]
  let n=Math.ceil((L-r-t)/2.5)
  for(let j=0;j<n;j++){
   let d=r+j*(L-r-t)/n;path.push([...point(d,2.15),height(i,d,L)])
  }
  let [x,z]=point(L-t,2.15),[u,v]=next.point(t,2.15)
  let [bx,bz]=P[(i+1)%5],a=edge(i).a,b=next.a
  let mx=bx+2.15*(sin(a)+sin(b))/(1+cos(a-b)),mz=bz-2.15*(cos(a)+cos(b))/(1+cos(a-b))
  let h=height(i,L-t,L),k=height((i+1)%5,t,next.L)
  for(let j=0;j<10;j++){
   let g=j/10,f=1-g
   path.push([x*f*f+2*mx*f*g+u*g*g,z*f*f+2*mz*f*g+v*g*g,h+(k-h)*smooth(g)])
  }
 }
 let total=0
 const cap=[]
 for(let j=0;j<path.length;j++){
  let [x,z,y]=path[j],[u,v,h]=path[(j+1)%path.length],a=atan2(v-z,u-x),d=hypot(u-x,v-z)
  let Y=25.2
  let uv=[total/10,0,(total+d)/10,Y/6.4]
  const A=[x,y,z],B=[u,h,v]
  // Seamless metal folds on the curved surface. Repeat distance is measured along the edge.
  const strip=(y1,y2,h1,h2,c,m)=>{
   quad(m,[x,y1,z],[u,h1,v],[u,h2,v],[x,y2,z],c)
  }
  // Each pair of triangular facets meets at a projected diagonal. Keep texture rows level.
  let b0=y,b1=h
  if(abs(b0-b1)>.015){
   // UV slope handled by split faces in the shared batcher.
   uv.push(b1/6.4,b0/6.4)
  }
  uv[1]=b0/6.4
  quad('metalTile',A,B,[u,Y,v],[x,Y,z],z>181.6&&x<162?0xffdfbe:W,uv)
  strip(Y,Y+.21,Y,Y+.21,0xebe7d8,'frontGlow')
  strip(y-.45,y,h-.45,h,0x858c91,'build')
  strip(y-.58,y-.45,h-.58,h-.45,gold,'frontGlow')
  let [xx,zz]=move(x,z,a,0,2.58),[uu,vv]=move(u,v,a,0,2.58)
  quad('build',[x,y-.58,z],[u,h-.58,v],[uu,h-.58,vv],[xx,y-.58,zz],0x84745e)
  cap.push([x,z]);total+=d
 }
 poly('roof',[cap],25.18,0xc6c7c2)
}
function entrance(i,t,w){
 const {bar,sign,L}=edge(i)
 let h=i?10.9:14.5
 sign(t,.45,.1,w,h,'shopGlass',[0,0,1.56,1])
 for(let j=0;j<=16;j++)bar(t+w*(j/16-.5),.55,h/2,.094,h,.22,dark)
 for(let k=1;k<=6;k++)bar(t,.57,h*k/6,w,.096,.22,dark)
 bar(t,1.45,5.02,w-.6,.29,3.95,0x283842)
 bar(t,3.47,5,w-.55,.12,.11,gold,'frontGlow')
 bar(t,1.37,4.77,18,.15,3.6,0xffde9d,'frontGlow')
 bar(t,.78,4.04,18.2,1.28,.6,0x865c43)
 for(let j=-6;j<=6;j++){
  bar(t+j*1.39,.89,1.82,.085,3.6,.135,0xc8b499)
  if(j%2===0)bar(t+j*1.39,1.065,1.25,.08,.85,.14,0xe2c274)
 }
 for(let j of [-1,1]){
  bar(t+j*9,1.05,2.28,.65,4.55,1.2,0x997450)
  for(let k=0;k<9;k++)bar(t+j*11.3+k*.14,.82,2.15,.07,4,.16,0xaa8252)
 }
 if(!i){
  for(let side of [-1,1]){
   sign(t+side*15,1.29,5.76,15.65,5.26,'shopGlass',[0,0,1,1])
   for(let shift of [0,1,2,3]){
    let q=t+side*(10.15+shift*1.78)
    bar(q,1.54,4.02,1.59,1.53,.22,0x8d4e26)
    for(let j=0;j<5;j++)bar(q-.65+j*.325,1.68,3.98,.08,1.28,.06,0xffc77d,'frontGlow')
   }
  }
 }
 sign(t,1.21,5.69,2.35,2.35,'doorNo',i?[.504,.005,.997,.995]:[.003,.005,.496,.995])
}
function billboard(i,t,y,w,h,idx){
 const {sign,bar}=edge(i)
 bar(t,2.57,y+h/2,w+.54,h+.54,1.03,0x475158)
 let x=(idx%2)*.25+.5,b=idx>1?0:.5
 sign(t,3.13,y,w,h,'ad',idx<0?[.001,.502,.498,.998]:[x+.002,b+.002,x+.248,b+.498])
}
export function flowers(plant){
 const {L,point}=edge(0)
 for(const s of [-1,1])for(let i=-6;i<=6;i++)for(const d of [-.41,0,.41]){
  const [x,z]=point(L/2+17*s+i*.49,10+d)
  plant((i+s)%3===0?7:11,x,z,.83,.63,.51)
 }
}
function plaza(){
 let {L,point,a,bar}=edge(0)
 const m=L/2
 // Narrow dark inlaid bands, entrance stairs and a freestanding faceted wayfinding column.
 for(let j=0;j<3;j++)bar(m,6.9-j*.7,.088+j*.064,22-j*1.1,.118,1.42,0xbbab98)
 for(let k of [-19,-15,15,19])bar(m+k,14,.057,.18,.019,22,0x817869)
 for(let k of [-14,-9,9,14]){
  let [x,z]=point(m+k,6.8)
  pole(x,0,z,x,.9,z,.23,steel,9);pole(x,.66,z,x,.73,z,.245,0xeeaa43,10)
  box(x,.91,z,.36,.04,.36,alum,a)
 }
 let [x,z]=point(m+15,23)
 box(x,.45,z,3.55,.9,3.1,dark,a)
 for(let j=0;j<4;j++){
  let w=j%2?1.91:2.95,ang=a+j*PI/2,[u,v]=move(x,z,ang,0,j%2?1.48:.96)
  wall('metalTile',u,v,ang,w,.81,cityWide?3.3:15.4,0xffffff,[0,0,.68,3.3])
 }
 for(let side of [0,PI]){
  let [u,v]=move(x,z,a+side,0,1.015)
  wall('directory',u,v,a+side,2.68,cityWide?1:2.04,cityWide?2.93:12.63,W)
 }
 box(x,cityWide?4.13:16.22,z,3.05,.21,2.02,0xefe4dc,a)
 // A stepped curb around the small forecourt flower beds.
 for(let q of [-1,1]){
  bar(m+q*17,10,.26,7.1,.5,2,0x9e9285)
  if(cityWide)continue
  bar(m+q*17,10,.64,6.7,.46,1.67,0x617b3f)
  for(let j=0;j<7;j++)bar(m+q*17-2.8+j*.94,10,.92,.77,.2,1.36,j%3?0xbc3545:0xf7ad41)
 }
}
function rooftop(){
 // Approximate the roof relative to its own outline. The aerial view is oblique,
 // so copying apparent roof positions as ground coordinates would shift it SE.
 const deck=25.18,frame=0xcbd4d5,cap=0xe3e3da,sill=0x66757a
 function block(x,z,w,d,h,c,y=deck,angle=0){
  box(x,y+h/2,z,w,h,d,c,angle,'roof')
 }
 // Service cores around the perimeter and within the atrium loop.
 function core(x,z,w,d,h=2.4){
  block(x,z,w,d,h,0xadafa8)
  block(x,z,w+.33,d+.33,.18,cap,deck+h)
  block(x,z,w-1,d-1,.08,0xc8c9bf,deck+h+.18)
  if(w+d>27){
   block(x-w*.15,z,w*.4,d*.44,.36,0x898f8f,deck+h+.26)
   for(let j=-2;j<=2;j++)block(x-w*.15,z+j*d*.08,w*.38,.18,.085,frame,deck+h+.62)
  }
 }
 for(let args of [[88,37,23,8],[124,44,10,14],[146,43,14,17],
  [144,75,16,12],[145,118,15,12],[146,153,16,26],
  [85,170,23,10],[53,171,21,10],[45,112,10,12],[44,75,12,10],
  [81,88,11,22,2],[96,116,11,25,2],[82,129,14,6,1.5]])core(...args)
 function plant(x,z,nx,nz){
  let w=nx*3.5,d=nz*4.5
  block(x,z,w+.4,d+.4,.28,0x788181)
  for(let j=0;j<nx;j++)for(let k=0;k<nz;k++){
   const X=x+(j-(nx-1)/2)*3.5,Z=z+(k-(nz-1)/2)*4.5
   block(X,Z,3.05,4.06,1.37,0xd8d9ce,deck+.28)
   for(let s of [-.93,.93]){
    pole(X,deck+1.65,Z+s,X,deck+1.78,Z+s,.81,0x4f5e62,8,.81,'roof')
    block(X,Z+s,.34,.34,.09,frame,deck+1.78)
   }
  }
 }
 for(let args of [[48,91,4,3],[50,129,3,2],[58,155,5,2],[81,48,4,2],
  [95,77,4,2],[101,92,2,3],[81,111,3,3],[142,60,5,2],
  [142,96,4,5],[144,133,4,2],[114,157,7,2],[112,173,6,1],[109,43,4,3],[145,173,5,2],[43,153,1,3]])plant(...args)
 for(let [x,z,w,d] of [[57,99,1.4,54],[74,100,1.2,61],[107,122,1.8,22],
  [96,101,15,1.3],[131,105,1.8,90],[100,163,72,1.35],[94,149,79,1.1]])block(x,z,w,d,.65,frame)
 // The arched galleries run around a utility court. Straight runs and quarter
 // turns use the same cross section to keep the roof continuous at each joint.
 const foot=deck+.91,half=4.83,bar=0xf3f1e6
 function gallery(n,section,stop=false){
  function p(t,j,up=0){
   const [x,z,theta]=section(t),s=j/3
   return [x-half*s*sin(theta),foot+1.12*(1-s*s)+up,z+half*s*cos(theta)]
  }
  for(let k=0;k<n;k++){
   const a=k/n,b=(k+1)/n
   for(let j=-3;j<3;j++){
    const glass=j<0?0x8fa8b1:0x70939d
    quad('roof',p(a,j),p(a,j+1),p(b,j+1),p(b,j),k%2?glass:0xdadfda)
    if(stop&&k===n-1){
     let A=p(1,j),B=p(1,j+1)
     quad('roof',A,B,[B[0],deck,B[2]],[A[0],deck,A[2]],sill)
    }
    const t=a+.061/n
    quad('roof',p(a,j,.055),p(a,j+1,.055),p(t,j+1,.055),p(t,j,.055),bar)
   }
   for(let j of [-3,3]){
    const A=p(a,j),B=p(b,j)
    quad('roof',[A[0],deck,A[2]],[B[0],deck,B[2]],B,A,sill)
    quad('roof',p(a,j,.07),p(b,j,.07),p(b,j*.925,.08),p(a,j*.925,.08),frame)
   }
  }
 }
 const run=(x,z,X,Z,n,stop)=>gallery(n,t=>[x+t*(X-x),z+t*(Z-z),atan2(Z-z,X-x)],stop)
 const turn=(z,ang)=>gallery(9,t=>{
  const a=ang+t*PI/2
  return [104+14*cos(a),z+14*sin(a),a+PI/2]
 })
 run(71,58,104,58,10);turn(72,-PI/2);run(118,72,118,87,4)
 run(118,113,118,126,4);turn(126,0);run(104,140,70,140,10)
 run(66,136,66,63,22);run(62.5,54.5,55,47,4,true);run(62,140,47,140,5,true)
 // Three distinct lanterns, including the elliptical pinwheel toward the east.
 function lantern(x,z,rx,rz,h,kind){
  const n=40
  const p=(i,s,y=foot+.2+h*(1-s*s))=>[x+rx*s*cos(i*2*PI/n),y,z+rz*s*sin(i*2*PI/n)]
  for(let i=0;i<n;i++){
   quad('roof',p(i,1,deck),p(i+1,1,deck),p(i+1,1.015),p(i,1.015),sill)
   for(let j=0;j<5;j++){
    const a=j/5,b=(j+1)/5
    const c=kind==='ring'?[0x637d84,bar,0x91a7a7,0x607d85,cap][j]:i%4<2?0x7498a3:0xe0e9e6
    quad('roof',p(i,a),p(i+1,a),p(i+1,b),p(i,b),c)
   }
  }
  pole(x,foot+.2+h,z,x,foot+.38+h,z,1.17,frame,12,1.17,'roof')
 }
 lantern(66,58,8.3,8.3,2.25,'radial')
 lantern(66,140,7.45,7.45,2.04,'ring')
 lantern(118,100,11.2,17.6,2.52,'radial')
}
// People’s Middle Road, first bay east of the main entrance. Approximate frontage.
function pizzeria(){
 const {bar,sign}=edge(1),t=9.92
 bar(t,.64,1.63,11.46,3.16,.4,dark)
 sign(t,.88,.1,11.42,3.03,'dining',[.002,.002,.998,.716])
 bar(t,1,4.04,11.58,1.70,.54,0x852029)
 sign(t,1.30,3.24,11.42,1.61,'dining',[.002,.721,.998,.998])
 bar(t,.98,3.13,11.55,.18,.61,dark)
 bar(t,1.65,3.12,3.6,.14,1.9,0xb32a20)
 bar(t,2.63,3.13,3.52,.06,.08,gold,'frontGlow')
 bar(t,.94,1.55,.08,3,.16,dark)
 bar(t,.95,2.54,2.6,.09,.15,steel)
 for(let j of [-1,1]){
  for(let d of [1.29,3.48,5.67])bar(t+d*j,.94,1.56,d===5.67?.2:.092,3.04,.21,dark)
  bar(t+3.48*j,.95,.31,4.34,.49,.25,0x784632)
  bar(t+3.48*j,1.05,.58,4.35,.06,.19,0xc19569)
  bar(t+.65*j,.94,1.13,1.23,.08,.13,0xcb9f6f)
  bar(t+.15*j,1.10,1.25,.047,.88,.06,gold)
  for(let h of [.84,1.66])bar(t+.15*j,.99,h,.045,.045,.21,gold)
 }
}
export function wanda(){
 const p=P
 poly('paving',[[[17,17],[162,20],[169,184],[24,185]]],.04,0xeee9e5,7)
 for(let i=0;i<5;i++){
  const {L,bar,sign}=edge(i)
  sign(L/2,0,-.06,L,25.3,'build',undefined,0x616973)
  sign(L/2,.18,.07,L,15.05,'shopGlass',[0,0,L/19,1])
  for(let k=0;k<L;k+=2.48)bar(k,.31,7.56,.13,15.1,.29,dark)
  for(let h of [2.8,5.13,7.6,10.1,12.56,14.85])bar(L/2,.32,h,L,.16,.23,dark)
  for(let k=0;k<L;k+=9.92)bar(k,.41,2.65,.43,5.24,.68,steel)
  bar(L/2,.4,5.35,L,.73,.71,0x455459)
 }
 wrap()
 // The illuminated south return in the riverfront photo faces the lower galleries.
 const south=edge(3)
 for(let i=0;i<5;i++){
  south.bar(13.6+i*25,2.22,15.62,.15,18.3,.1,alum)
  south.bar(13.7+i*25,2.275,15.62,.059,18.3,.07,gold,'frontGlow')
 }
 const upperWest=edge(4)
 upperWest.sign(51.5,2.27,21.4,17.1,3.18,'redLetters',[0,0,1,1])
 let {L,bar,sign}=edge(0)
 entrance(0,L/2,36)
 entrance(4,52,22)
 for(let j=-4;j<=4;j++)bar(L/2+j*2,-.4,26.95,.068,3.65,.14,0x464546)
 sign(L/2,.38,25.59,25.9,4.76,'redLetters',[0,0,1,1])
 // Uninterrupted diamond cladding above the main glass curtain.
 for(const side of [-1,1])for(const y of [1.5,2.06,2.62]){
  const t=L/2+side*(7.91+y*.21)
  bar(t,10,y,.065,2*y,.061,steel)
 }
 for(const side of [-1,1]){
  bar(L/2+side*17,14,.23,10.8,.51,5.7,0xb2a58e)
  bar(L/2+side*17,14,.62,10.1,.54,5.19,0x718336)
  bar(L/2+side*17,14,.93,9.5,.24,1.93,0x7b2836)
 }
 if(!cityWide)for(let i=0;i<3;i++)billboard(1,26+i*12.3,9.2,10.65,12.9,i)
 if(!cityWide)for(let i=0;i<2;i++)billboard(4,79+i*11.8,8.2,10.35,13.2,i+2)
 // West-facing food tenant. Door location follows the entrance description, not a survey.
 const west=edge(4)
 west.bar(70,.85,4.15,12.45,1.8,1.21,0x922a21)
 west.sign(70,1.49,3.3,12.18,1.7,'ad',[.001,.253,.499,.498])
 west.bar(70,1.3,3.21,12.4,.12,2.17,gold)
 for(let j of [-1,1]){
  west.bar(70+5.74*j,.88,1.64,.59,3.15,1.09,0x952a1e)
  west.bar(70+5.74*j,1.46,1.64,.1,2.89,.1,gold,'frontGlow')
  for(let k=0;k<6;k++)west.bar(70+j*(1.14+.68*k),.87,1.5,.076,2.99,.18,0xb8925b)
 }
 west.bar(70,.72,1.22,11.04,.14,.3,0xc6964e)
 for(let k=0;k<4;k++)west.bar(68.77+k*.83,.85,1.51,.07,3.02,.37,0xbcb9ac)
 pizzeria();plaza();rooftop()
}
