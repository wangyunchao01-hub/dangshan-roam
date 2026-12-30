// 砀中新校区东侧运动区。南门局部坐标，+x 向东，+z 向南。
// 400 m 场地和室外球场见 2023 迈瑞 ESG 报告。南篮球区、看台、白檐蓝玻璃
// 体育馆及操场色彩参考 2026-08 砀山发布与 2026-04 拂晓报实景。
// 北侧球场参考中设设计院总图。数量、开间、座位、器材与标线均为推绘。
import * as T from 'three'
import {PI,cos,sin,move,box,patch,pole,quad,poly,wall,tex} from './geom.js'

const turn=.066, xy=(x,z)=>move(3860,-1380,turn,x,z)
const xyz=(x,y,z)=>{const [u,v]=xy(x,z);return [u,y,v]}
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(p=>xy(...p))
const buildings=[],blockers=[],fields=[],trees=[]
function barrier(x,z,u,v,r,h,k='pole'){blockers.push([...xy(x,z),...xy(u,v),r,h,k])}
function stop(x,z,r,h){barrier(x,z,x,z,r,h)}
function spot(name,x,z,yaw,dist,tilt,y,u,v,a){
 return {name,view:[...xy(x,z),yaw+turn,dist,tilt,y],walk:[...xy(u,v),a+turn]}
}
export const sports={buildings,blockers,fields,trees,spots:[
 spot('田径场',196,-143,-2.68,146,.57,2,155.8,-104,-1.67),
 spot('体育馆',192,-289,-1.79,82,.21,10,192,-273,-PI/2)
]}

const white=0xfffbe8, concrete=0xdcdad4, slate=0x415058, steel=0xbccad0
const cube=(x,y,z,w,h,d,c,m='build',a=0)=>box(...xyz(x,y,z),w,h,d,c,turn+a,m)
const rod=(x,y,z,u,Y,v,r,c,m='detail',n=6,t=r)=>pole(...xyz(x,y,z),...xyz(u,Y,v),r,c,n,t,m)
const face=(m,a,b,c,d,col,uv,ao)=>quad(m,xyz(...a),xyz(...b),xyz(...c),xyz(...d),col,uv,ao)
const flat=(x,z,w,d,y,col,m='paint',a=0,uv)=>patch(m,...xyz(x,y,z),w,d,turn+a,col,uv)
const W=199,Z=-141,inner=36.5,lane=1.22,outer=inner+lane*8,half=(400-2*PI*(inner+.3))/4
function oval(r){
 let a=[]
 for(const dir of [-1,1])for(let k=0;k<=64;k++){
  const t=PI*k/64
  a.push(xy(W+dir*r*cos(t),Z+dir*(half+r*sin(t))))
 }
 return a
}
const hallX=192,hallZ=-325
// The curtain wall turns in towards the central hall. Model the actual base
// in plan, including the recessed centre, for the walk and overhead camera.
const front=x=>-287+4.2*(x/50)**2
let outline=[xy(142,-363),xy(242,-363)]
for(let i=20;i>=-20;i--)outline.push(xy(hallX+i*2.5,front(i*2.5)))
buildings.push([outline,23.6,'体育馆与游泳馆'],[rect(141.9,-141,11.8,85),8.3,'运动场看台'])
fields.push([oval(outer+.27),'#d66456'],[oval(inner-.15),'#3a975f'])
const courts=[]
for(const z of [-29,-252.5]){
 const xs=z===-29?[150,171,192,213,234]:[150,171,213,234]
 fields.push([rect(192,z,103,35),'#c66058'])
 for(const x of xs){
  courts.push([x,z]);fields.push([rect(x,z,15,28),'#3b9683'])
  for(const s of [-1,1])barrier(x-.51,z+s*15.21,x+.51,z+s*15.21,.55,3.9)
 }
}
for(const s of [-1,1]){
 const z=Z+s*52.5
 for(const side of [-1,1])barrier(W+side*3.66,z,W+side*3.66,z+s*2.1,.066,2.5)
 barrier(W-3.66,z+s*2.1,W+3.66,z+s*2.1,.055,2.5)
}
const mast=[[149,-79],[149,-202],[248,-79],[248,-202]]
for(const [x,z] of mast)stop(x,z,.35,16)
barrier(149.84,-144,149.84,-138,1.18,1.06,'wall')
stop(150,-141,.13,12)
for(const x of [140,143,146])for(const z of [-61,-64,-67,-70])stop(x,z,.09,2.4)
for(const z of [-89,-193,-228])trees.push(['park',...xy(137,z)])
for(let z=-361;z<-290;z+=9)for(const x of [137,247])trees.push(['tree',...xy(x,z)])
for(const x of [144,156,168,216,228,240])trees.push(['park',...xy(x,-277)])
for(const x of [146,163,180,204,221,238])trees.push(['park',...xy(x,-366)])
for(const z of [-227,-218,-209,-72,-63,-54])trees.push(['tree',...xy(248,z)])
// Two entry plinths and steps below the projecting canopy.
barrier(183.8,-284.2,183.8,-280.4,.61,5.5,'wall')
barrier(200.2,-284.2,200.2,-280.4,.61,5.5,'wall')
barrier(185.6,-284,198.4,-284,2.73,1.1,'wall')

// Shared atlas. The sport paint is rasterised for a clean edge even in a
// distant small-screen view. On the pitch and track long lines are meshes.
function atlas(g){
 const drawStar=(x,y,r,a)=>{
  g.beginPath()
  for(let k=0;k<10;k++){
   let b=a+k*PI/5,l=k%2?r*.381966:r
   g.lineTo(x+l*cos(b),y+l*sin(b))
  }
  g.closePath();g.fill()
 }
 g.save();g.beginPath();g.rect(0,0,512,1024);g.clip()
 g.fillStyle='#c95350';g.fillRect(0,0,512,1024)
 g.translate(256,512);g.scale(32,32)
 g.fillStyle='#19947e';g.fillRect(-7.54,-14.04,15.08,28.08)
 g.lineWidth=.085;g.strokeStyle='#fff9df'
 g.strokeRect(-7.5,-14,15,28)
 function arc(x,y,r,a=0,b=PI*2){g.beginPath();g.arc(x,y,r,a,b);g.stroke()}
 g.beginPath();g.moveTo(-7.5,0);g.lineTo(7.5,0);g.stroke()
 arc(0,0,1.8)
 for(let s=0;s<2;s++){
  g.rotate(PI)
  g.fillStyle='#bb5247';g.fillRect(-2.45,-14,4.9,5.8);g.strokeRect(-2.45,-14,4.9,5.8)
  arc(0,-8.2,1.8,0,PI);g.setLineDash([.3,.3]);arc(0,-8.2,1.8,PI,2*PI);g.setLineDash([])
  const a=Math.acos(6.6/6.75)
  arc(0,-12.425,6.75,a,PI-a)
  arc(0,-12.425,1.25,0,PI)
  for(const t of [-1,1]){
   g.beginPath();g.moveTo(t*6.6,-14);g.lineTo(t*6.6,-12.425+6.75*sin(a));g.stroke()
   for(let y=-12.4;y<-8.4;y+=.88){
    g.beginPath();g.moveTo(2.45*t,y);g.lineTo(2.68*t,y);g.stroke()
   }
  }
 }
 g.restore()
 g.fillStyle='#e61724';g.fillRect(512,0,512,342);g.fillStyle='#ffde38'
 g.save();g.translate(512,0);g.scale(512/30,342/20)
 drawStar(5,5,3,-PI/2)
 for(const [x,y]of [[10,2],[12,4],[12,7],[10,8]])drawStar(x,y,1,Math.atan2(5-y,5-x))
 g.restore()
 g.fillStyle='#2a4655';g.fillRect(512,344,512,130)
 g.fillStyle='#fff7d9';g.textAlign='center';g.textBaseline='middle'
 g.font='600 57px "PingFang SC","Microsoft YaHei",sans-serif'
 g.fillText('体 育 馆　游 泳 馆',768,407,460)
 g.fillStyle='#bf3c32';g.fillRect(512,476,512,540)
 g.fillStyle='#fff5dc';g.font='italic bold 94px Arial'
 for(let i=0;i<8;i++)g.fillText(String(i+1),576+i%4*128,578+Math.floor(i/4)*205)
}
const uv=(x,y,w,h)=>[(x+1)/1024,1-(y+h-1)/1024,(x+w-1)/1024,1-(y+1)/1024]
export function sportsMaterials(){
 const base={side:T.DoubleSide,vertexColors:true}
 const glass=tex(384,384,(g,w,h)=>{
  const f=g.createLinearGradient(0,0,0,h)
  f.addColorStop(0,'#183c55');f.addColorStop(.075,'#34759e');f.addColorStop(.42,'#569ec3')
  f.addColorStop(.68,'#46799a');f.addColorStop(1,'#132c40');g.fillStyle=f;g.fillRect(0,0,w,h)
  for(let j=0;j<8;j++){
   g.fillStyle=j%3?'#fff1':'#05192119';g.fillRect(48*j,0,47,h)
   g.fillStyle='#0e294785';g.fillRect(j*48,0,1.8,h)
   g.fillStyle='#c6f5fd7d';g.fillRect(j*48+2,0,1,h)
  }
  for(let j=0;j<=6;j++){g.fillStyle='#122938a0';g.fillRect(0,j*64-2,w,2)}
 })
 const net=tex(128,128,(g,w,h)=>{
  g.fillStyle='#ffffff'
  for(let j=0;j<4;j++){g.fillRect(0,j*32,w,3);g.fillRect(j*32,0,3,h)}
 })
 const letters=tex(1024,1024,atlas,false)
 return {
  sportsGlass:new T.MeshLambertMaterial({...base,map:glass,emissive:0x89bdda,emissiveMap:glass,emissiveIntensity:.26}),
  sportsNet:new T.MeshLambertMaterial({...base,map:net,alphaTest:.35}),
  sportsAtlas:new T.MeshLambertMaterial({...base,map:letters,emissiveMap:letters,emissive:0xfffbe4,emissiveIntensity:.12})
 }
}

function arc(x,z,y,r,a,b,w,c,n=32,m='paint'){
 const pt=(i,D)=>{const t=a+(b-a)*i/n;return [x+D*cos(t),y,z+D*sin(t)]}
 for(let i=0;i<n;i++)face(m,pt(i,r+w/2),pt(i,r-w/2),pt(i+1,r-w/2),pt(i+1,r+w/2),c)
}
function pitch(){
 const green=0x167445,red=0xbb3933
 // Do not stack large near-coplanar surfaces. Cut explicit holes for the
 // infield and the pitch to keep the distant bends legible at altitude.
 poly('build',[oval(outer+.55),oval(outer+.32)],.04,0xb5b9af)
 poly('build',[oval(outer+.32),oval(inner-.06)],.04,red)
 poly('build',[oval(inner-.06),rect(W,Z,68,105)],.04,green)
 // Clip the mowing bands to the 105 x 68 pitch, leaving the curved
 // green apron uninterrupted. Markings share a small depth bias.
 for(let i=0;i<18;i++){
  const stride=105/18
  flat(W,Z+(i-8.5)*stride,68,stride,.04,i%2?0x087342:0x369458,'build')
 }
 const ink=(x,z,w,d)=>flat(x,z,w,d,.046,white)
 ink(W,Z,68,.142);arc(W,Z,.047,9.15,0,2*PI,.13,white,72)
 flat(W,Z,.31,.31,.047,white,'paint',PI/4)
 for(const s of [-1,1]){
  const goal=Z+s*52.5
  ink(W+s*34,Z,.14,105);ink(W,goal,68.14,.14)
  for(const [w,d] of [[40.32,16.5],[18.32,5.5]]){
   ink(W,goal-s*d,w,.13)
   for(const k of [-1,1])ink(W+w*k/2,goal-s*d/2,.13,d)
  }
  const dl=Math.acos(5.5/9.15),a=-s*PI/2
  arc(W,goal-s*11,.047,9.15,a-dl,a+dl,.13,white)
  flat(W,goal-s*11,.28,.28,.047,white,'paint',PI/4)
  for(const k of [-1,1]){
   const h=Math.atan2(-s,-k)
   arc(W+k*34,goal,.047,1,h-PI/4,h+PI/4,.12,white,10)
   const x=W+k*3.66
   rod(x,.03,goal,x,2.53,goal,.06,white,'build',8)
   rod(x,2.49,goal,x,2.49,goal+1.14*s,.035,steel)
   rod(x,.06,goal,x,.06,goal+2.1*s,.035,steel)
   face('sportsNet',[x,.06,goal],[x,.06,goal+2.1*s],[x,2.49,goal+1.14*s],[x,2.49,goal],white,[0,0,4,5])
  }
  cube(W,2.49,goal,7.41,.12,.12,white)
  cube(W,.061,goal+s*2.1,7.4,.069,.069,steel)
  cube(W,2.49,goal+s*1.14,7.4,.069,.057,steel,'detail')
  for(const [y,z,h,v,rows] of [[.06,2.1,2.49,1.14,5],[2.49,1.14,2.49,0,2.5]]){
   face('sportsNet',[W-3.66,y,goal+s*z],[W+3.66,y,goal+s*z],[W+3.66,h,goal+s*v],[W-3.66,h,goal+s*v],white,[0,0,15,rows])
  }
 }
 // 8 lanes. The radius at the measurement line rather than the inner kerb
 // determines the length of the straights. Add the 100 m chute on the west.
 const finish=Z+half,start=finish-100
 for(const s of [-1,1]){
  const cut=Z+s*half,end=s<0?start-5:finish+15,edge=W-outer-.54
  const path=[xy(edge,cut),xy(edge,end),xy(W-inner,end)]
  for(let i=24;i>=0;i--){
   const y=(end-cut)*i/24
   path.push(xy(W-Math.sqrt((outer+.32)**2-y*y),cut+y))
  }
  poly('build',[path],.04,red)
 }
 for(let i=0;i<=8;i++){
  const r=inner+i*lane
  for(const s of [-1,1]){
   const a=s===1?0:PI
   arc(W,Z+s*half,.042,r,a,a+PI,.086,white,72)
   flat(W+s*r,s<0?(start+finish+10)/2:Z,.086,s<0?120:half*2,.042,white)
  }
  if(i===8)continue
  const R=r+lane/2
  const stagger=2*PI*Math.max(0,i*lane-.10)
  const t=PI-stagger/R
  flat(W+R*cos(t),finish+R*sin(t),lane,.104,.048,white,'paint',t)
  flat(W-R,finish-1.25,.91,1.52,.047,0xffffff,'sportsAtlas',PI,uv(512+i%4*128,476+Math.floor(i/4)*205,128,205))
  for(const m of [10,20,30,40,50,60,70,80,90]){
   flat(W-r-.14,start+m,.26,.076,.044,m%30?white:0xe7be46)
  }
 }
 for(const z of [finish,start])flat(W-inner-4*lane,z,lane*8,.13,.05,white)
 for(const [x,z] of mast){
  cube(x,.34,z,.62,.68,.62,concrete)
  rod(x,.45,z,x,16,z,.14,steel,'build',8,.085)
  cube(x,15.94,z,.15,.18,3.03,steel)
  for(let i=-1;i<=1;i++){
   const sign=x<W?1:-1
   cube(x,16.32,z+i*.93,.275,.63,.8,slate,'solid')
   cube(x+sign*.148,16.32,z+i*.93,.032,.57,.72,0xffefc7,'glow')
  }
 }
}

function stands(){
 cube(141.9,.77,Z,11.8,1.56,85,0xc8cbca)
 cube(136.5,2.97,Z,1,4.43,85,concrete)
 cube(147.88,1.46,Z,.24,.22,85,0x903e34)
 cube(141.7,1.572,Z,11.97,.074,85.32,0xe6dfce)
 for(let r=0;r<9;r++){
  const x=145.53-r*.94,top=1.97+.379*r
  cube((136.86+x+.47)/2,(1.60+top)/2,Z,x+.47-136.86,top-1.60,84.8,r%2?0xc5c6be:0xcfd1ca)
  cube(x+.45,top-.06,Z,.076,.10,84.8,0xaea998,'solid')
  for(let b=-3;b<=3;b++){
   const z=Z+b*12,c=b===0?0xbe342d:(r<3?0x226679:r<6?0x3f98ac:0x8ebfc7)
   // Separate seating into bays with clear stair aisles.
   cube(x-.03,top+.18,z,.37,.33,9.8,0x849293)
   cube(x+.03,top+.37,z,.51,.089,9.94,c)
   cube(x-.19,top+.53,z,.087,.31,9.94,c)
   for(let i=-8;i<=8;i++){
    cube(x-.05,top+.445,z+.55*i,.335,.11,.05,0x4a5556,'detail')
    cube(x-.20,top+.607,z+.55*i,.10,.134,.044,0x55666a,'detail')
   }
  }
  for(let b=-3.5;b<=3.5;b++){
   const z=Z+b*12
   cube(x+.59,top-.1,z,.325,.19,.78,0xe6dec7,'detail')
  }
 }
 for(let b=-3.5;b<=3.5;b++){
  const z=Z+b*12
  cube(136.5,6.53,z,.39,3.56,.42,0x6f858b)
  rod(136.5,5.58,z,140.1,7.54,z,.14,0x758d97,'build')
  rod(136.5,7.45,z,148,7.98,z,.12,steel,'build')
  rod(136.5,8.09,z,148,8.54,z,.11,steel,'build')
  for(let i=0;i<8;i++){
   const x=136.5+i*1.4
   rod(x,7.48+.064*i+(i%2)*.58,z,x+1.4,7.54+.064*i+((i+1)%2)*.58,z,.05,steel)
  }
 }
 for(let j=0;j<8;j++){
  const x=135.3+1.65*j
  const y=8.21+.075*j
  cube(x+.825,y,Z,1.67,.22,86.5,j%2?0xc1d7da:0xe1eeea)
  cube(x,y+.09,Z,.07,.13,86.5,0xa9c6ce,'solid')
 }
 cube(148.51,8.55,Z,.21,.71,86.75,0xf3f4ed)
 for(const s of [-1,1]){
  cube(142,8.19,Z+s*43.22,13.3,.51,.21,0xe3ebee)
  for(let k=0;k<4;k++){
   const z=Z+s*(42.55-k*1.36)
   cube(135.98,1.37,z,.075,2.33,1.17,k%2?0x2b5062:0x8aa8ae,'detail')
  }
 }
 // A low dais just beyond the lane with an aluminium pole, crossed stair
 // treads, and a textured flag following a shallow corrugated surface.
 for(let r=0;r<5;r++)cube(149.84,.095+r*.188,Z,2.55-.22*r,.19,7.26-.53*r,r<4?0xccb5ac:0xa4523d)
 rod(150,.92,Z,150,12.48,Z,.108,steel,'solid',12,.066)
 rod(150,12.43,Z,150,12.61,Z,.14,0xf0d583,'solid',10,.067)
 const silk=(i,v)=>{
  let t=i/18
  return [150+.22*sin(t*PI*3.76+v*.3)*t,12.26-v*2.01-.35*t+.11*t*sin(7*t),Z-.084-t*3.02]
 }
 for(let i=0;i<18;i++)face('sportsAtlas',silk(i,1),silk(i+1,1),silk(i+1,0),silk(i,0),0xffffff,
   [.501+i*.498/18,.668,.501+(i+1)*.498/18,.999])
}

function outdoor(){
 for(const z of [-29,-252.5]){
  const playing=courts.filter(q=>q[1]===z).map(([x,b])=>rect(x,b,16,32))
  poly('build',[rect(192,z,103,35),...playing],.038,0xc5554b)
  for(const k of [-1,1])flat(192,z+k*17.43,103,.12,.048,0xe7dfd3)
 }
 for(const [x,z]of courts){
  flat(x,z,16,32,.038,0xffffff,'sportsAtlas',0,uv(0,0,512,1024))
  for(const s of [-1,1]){
   const post=z+s*15.21,b=z+s*12.8,hoop=z+s*12.425,navy=0x1d5167
   cube(x,.32,post,1.48,.58,1.21,navy)
   cube(x,.645,post,1.33,.095,1.14,0x409697,'detail')
   cube(x,1.83,post,.20,2.35,.21,navy)
   rod(x,2.88,post,x,3.3,b,.1,navy,'build')
   rod(x,1.47,post,x,3.08,b+s*1.29,.069,navy)
   for(const t of [-1,1]){
    rod(x,3.16,b+s*.85,x+t*.615,3.58,b+s*.055,.041,navy)
    cube(x+t*.895,3.43,b,.055,1.07,.09,navy)
    cube(x,3.43+t*.526,b,1.81,.047,.088,navy)
    cube(x+t*.29,3.29,b-s*.065,.041,.47,.017,0xc94734,'detail')
    cube(x,3.29+t*.217,b-s*.065,.61,.046,.017,0xc94734,'detail')
   }
   cube(x,3.43,b,1.76,1.02,.052,0xd2e2dc)
   cube(x,3.05,b-.076*s,.145,.064,.155,0xd24416)
   arc(x,hoop,3.052,.227,0,2*PI,.045,0xef4e2a,18,'solid')
   for(let i=0;i<12;i++){
    const a=PI*i/6,b=PI*(i+1)/6
    const pt=(a,r,h)=>[x+r*cos(a),h,hoop+r*sin(a)]
    face('sportsNet',pt(a,.15,2.65),pt(b,.15,2.65),pt(b,.213,3.049),pt(a,.213,3.049),0xffffff,[0,0,.5,1.5])
   }
  }
 }
 // The apparatus is visible at the southwest bend in the opening report.
 flat(143,-66,16,26,.029,0x23815f,'build')
 flat(143,-214.6,16,26,.029,0x23815f,'build')
 flat(192,-252.5,13,35,.063,0xcfc6b4,'build')
 for(const x of [140,143,146]){
  for(let i=0;i<4;i++){
   const z=-61-3*i
   cube(x,1.21,z,.10,2.42,.10,0x13587b)
   cube(x,2.43,z,.135,.067,.135,0xf8d753)
   if(i<3)cube(x,2.34-i*.28,z-1.5,.05,.05,3,0xe6c054)
  }
 }
}

function hall(){
 const ivory=0xf3ebd6,light=0xfff8e8,shadow=0x677d80
 // The two half-roofs rise away from the valley at the entrance.
 const roof=t=>17.45+5.68*(t/50)**2
 const F=(x,y,dz=0)=>[hallX+x,y,front(x)+dz]
 const A=(x,dz,h)=>F(x,roof(x)+h,dz)
 const R=(x,z,dy=0)=>[hallX+x,roof(x)+dy,z]
 cube(hallX,.43,hallZ,100,.88,76,0xb8b7b4)
 cube(hallX,2.39,hallZ,99.9,4.7,75.8,0x445760)
 for(let i=-20;i<20;i++){
  const u=2.5*i,v=u+2.5
  const glass=Math.abs(i+.5)>1.5&&Math.abs(i+.5)<16.5
  // Warm stone end wings flank the blue double-height curtain wall.
  face('build',F(u,0),F(v,0),F(v,.92),F(u,.92),concrete)
  face('sportsGlass',F(u,.92),F(v,.92),F(v,4.62),F(u,4.62),0xe0ebf1,[(i+20)/4,0,(i+21)/4,.52])
  face('build',F(u,4.62,.4),F(v,4.62,.4),F(v,5.19,.4),F(u,5.19,.4),ivory)
  face('build',F(u,4.62,.4),F(u,4.62),F(v,4.62),F(v,4.62,.4),shadow)
  if(glass||Math.abs(i+.5)<1.5)
   face('sportsGlass',F(u,5.19,.2),F(v,5.19,.2),A(v,.2,-.95),A(u,.2,-.95),0xfcffff,[(20+i)/5,0,(21+i)/5,1])
  else face('build',F(u,5.19,.2),F(v,5.19,.2),A(v,.2,-.95),A(u,.2,-.95),i%2?ivory:0xeee6d7)
  // Continuous cornice, folded leading edge, and metal deck in matching bays.
  face('build',A(u,1,-1.1),A(v,1,-1.1),A(v,1,.55),A(u,1,.55),light)
  face('build',A(u,1,-1.1),A(u,.17,-1.1),A(v,.17,-1.1),A(v,1,-1.1),0xc9c5bc)
  face('roof',A(u,1,.56),A(v,1,.56),R(v,-363.5,.56),R(u,-363.5,.56),i%2?0x80969f:0x839aa3)
  face('build',R(v,-363.3,0),R(u,-363.3,0),R(u,-363.3,.56),R(v,-363.3,.56),light)
  face('build',R(v,-363),R(u,-363),[hallX+u,0,-363],[hallX+v,0,-363],i%3?concrete:0xb3bbc0)
  cube(hallX+u,2.7,front(u)+.092,.12,4.1,.18,slate,'solid')
  const h=roof(u)-6.2
  cube(hallX+u,5.2+h*.5,front(u)+.27,.085,h,.129,glass?0x98b3bc:0xdcd3bd,'solid')
  if(i%2===0)cube(hallX+u,roof(u)+.65,(front(u)-362.5)/2,.15,.21,front(u)+364.4,0xbac7cb,'roof')
  for(const z of [-349,-325,-301]){
   // Narrow skylight strips sit under raised silver monitor caps.
   cube(hallX+u+1.25,roof(u+1.25)+.89,z,2.52,.59,2.15,0x4c687c,'roof')
   cube(hallX+u+1.25,roof(u+1.25)+1.22,z,2.54,.16,2.49,0xe4e6de,'roof')
  }
 }
 for(const s of [-1,1]){
  const X=hallX+50*s
  cube(X,11.7,-322.88,.34,23.5,80.25,0xe8e5dd)
  for(let i=0;i<16;i++){
   const z=-360+4.88*i
   cube(X+.32*s,10.1,z,.31,20.2,.325,ivory)
   for(const [y,h] of [[2.83,3.36],[12.92,8.46]])
    wall('sportsGlass',...xy(X+.19*s,z),turn-s*PI/2,4.64,y-h/2,h,0xffffff,[0,0,.47,.8])
  }
  cube(X,23.5,-322.57,1.33,1.23,81.74,ivory)
  cube(X,20.97,-322.57,.82,.23,80.6,shadow)
  for(const x of [3.42,38.15]){
   const h=roof(x)-5.82,a=x*s
   rod(hallX+a*.91,5.1,front(a)+.62,hallX+a*1.105,5.1+h,front(a*1.105)+.64,.73,light,'build',4,1.14)
  }
  cube(hallX+8.2*s,2.73,-282.35,1.08,5.46,4.45,0xf6eddd)
  cube(hallX+8.2*s,1.04,-281.28,1.17,1.97,2.54,0xb5a69c)
 }
 cube(hallX,5.33,-283.7,20.4,.63,8.02,ivory)
 cube(hallX,5.09,-279.62,20.51,.13,.15,0x916958,'solid')
 for(let i=0;i<6;i++)cube(hallX,.078+i*.157,-284.1-i*.4,15.3,.16,5.85-i*.79,0xe5e1d3)
 for(let i=-4;i<=4;i++){
  const x=hallX+i*1.42
  cube(x,2.3,-286.8,1.35,2.78,.12,0x375666)
  cube(x-.69,2.38,-286.69,.061,2.92,.09,steel,'detail')
  cube(x+.51,2.05,-286.6,.054,.79,.088,0xd6c595,'detail')
 }
 wall('sportsAtlas',...xy(hallX,-286.48),turn,6.11,3.78,1.19,0xffffff,uv(512,344,512,130))
 flat(hallX,-282.15,26,16,.004,0xffffff,'ao')
}
export function buildSports(){pitch();stands();outdoor();hall()}
