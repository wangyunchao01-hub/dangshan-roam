// East expansion around the new Dangshan High School. All coordinates are
// metres in the same WGS84 approximation as the city. See 新砀中街区校绘.md.
import {cityWide} from './jt-mode.js'
import * as T from 'three'
import {box,pole,tex,move,eachLine,poly,patch,wall,quad,PI,atan2,cos,sin,hypot} from './geom.js'
import {outerBuilding} from './outerbuild.js'
const bounds=[[3420,-1980],[4360,-1980],[4360,-1040],[3420,-1040]]
// Keep the carriageways separate. Their centre-to-centre distance varies.
const roads=[]
const road=(name,w,p)=>{roads.push({p,w,name,kind:'satellite'});return p}
const n=road('迈瑞大道',12.6,[[3427,-1434.78],[3533.05,-1419.45],[3668.34,-1391.79],[3974.86,-1329.15],[4151.51,-1300.44],[4264.8,-1282.03],[4353,-1275.27]])
const s=road('迈瑞大道',12.6,[[3427,-1406.02],[3667.63,-1363.01],[3691.57,-1358.73],[4119.08,-1272.43],[4146.05,-1269.75],[4353,-1249.15]])
const w=road('陇海路',21.6,[[3694,-1787],[3668.34,-1391.79],[3667.63,-1363.01],[3647.2,-1048]])
const e=road('校园东侧路',15.4,[[4178,-1760],[4151.51,-1300.44],[4146.05,-1269.75],[4133.4,-1048]])
const at=(p,x)=>{
 const k=p===w||p===e?1:0
 let j=1
 while(j<p.length-1&&x>p[j][k])j++
 const [u,v]=p[j-1],[U,V]=p[j],t=(x-p[j-1][k])/(p[j][k]-p[j-1][k])
 return [u+(U-u)*t,v+(V-v)*t,atan2(V-v,U-u)]
}
const along=(p,x,f)=>{const [u,v,a]=at(p,x);return [...move(u,v,a,0,f),a]}
const portal=(x,z)=>move(3860,-1380,.066,x,z)
const drive=[3858.2145815,-1352.9874952,-PI/2+.066]
const trees=[],blockers=[],buildings=[],blocks=[],lamps=[],names=[],beds=[]
const line=(p,q,r,h,kind='pole')=>blockers.push([...p,...q,r,h,kind])
const pin=(p,r,h)=>line(p,p,r,h)
const rect=(x,z,w,d,a)=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>move(x,z,a,u*w/2,v*d/2))
const white=0xfff8e4,light=0xdbe1cf,dark=0x475861
const fixedRand=(x,z)=>{const f=sin(x*12.558+z*.025)*25213.723;return f-Math.floor(f)}
function home(x,z,b,d,a,f,style='house',tone='grey'){
 const ring=rect(x,z,b,d,a)
 const h=style==='shed'?f+.72:3.08*f+1.1+(f<=4?Math.min(2.55,d*.155):1.8)
 buildings.push([ring,h,style==='shed'?'厂房':f>4?'住宅楼':'村舍'])
 blocks.push({ring,x,z,b,d,a,f,style,tone})
}
// Northern village and remaining sheds, based on roof groupings only.
for(const [x,z,b,d] of [[3467,-1961,61,18],[3552,-1960,74,21],[3638,-1963,75,16],[3729,-1962,74,20],[3819,-1961,79,18],[3901,-1961,73,21],[3951,-1964,23,15],[3722,-1907,49,19],[3787,-1908,60,21],[3838,-1907,27,22],[3740,-1866,85,20],[3827,-1866,56,23],[3757,-1820,68,19],[3832,-1820,63,21],[3919,-1819,41,20],[3963,-1818,30,19],[3519,-1910,37,14]]){
 const count=Math.max(1,Math.round(b/20)),span=b/count
 for(let j=0;j<count;j++){
  const seed=fixedRand(x+j,z)
  home(x+span*(j+.5-count*.5),z+(seed-.5)*3,span-2.8,d-seed*4,(seed-.5)*.14,seed>.72?2:1,'house',seed>.53?'blue':seed<.16?'rust':'grey')
 }
}
for(const p of [
 [3439,-1819,20,58,.16,6,'shed','rust'],[3496,-1805,39,60,.16,8,'shed','grey'],
 [3584,-1784,105,69,.146,10,'shed','light'],[3626,-1842,29,15,.1,2],
 [3508,-1176,150,37,.084,9,'shed','blue'],[3508,-1117,151,44,.074,8,'shed','light'],
 [3512,-1279,23,15,.1,2],[3556,-1273,21,15,.098,2],
 [3719,-1196,63,19,.11,13],[3793,-1186,34,18,.11,11],[3794,-1074,115,19,.105,15],
 [4043,-1212,81,18,.122,12],[4099,-1204,21,22,.12,12],
 [3928,-1105,58,68,.074,7,'shed','light'],[4041,-1113,109,32,.093,7,'shed','light'],
 [4228,-1130,81,27,.1,7,'shed','blue'],[4322,-1135,57,24,.105,7,'shed','grey'],
 [4312,-1082,62,36,.105,6,'shed','grey']
])home(...p)
const lake=[[3421,-1381],[3629,-1340],[3633,-1323],[3631,-1302],[3421,-1341]]
for(let i=0;i<lake.length;i++)line(lake[i],lake[(i+1)%lake.length],.24,1.09,'wall')
function plant(x,z,kind='tree'){trees.push([kind,x,z])}
for(const [x0,z0,cols,rows,dx,dz] of [[3434,-1713,14,12,15,18],[3440,-1258,4,3,13,13],[3993,-1956,9,10,12,18],[4210,-1718,8,11,19,19],[4184,-1226,9,3,19,17],[3696,-1156,10,3,14,16]]){
 for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
  const x=x0+i*dx,z=z0+j*dz,r=fixedRand(x,z)
  if(r<.1)continue
  plant(x+1.45*r,z+2*r,r>.86?'bloom':'park')
 }
}
for(let i=0;i<17;i++)plant(3432+11.6*i,-1335+2.32*i,'willow')
for(let z=-1936;z<-1770;z+=17)for(let i=0;i<3;i++)plant(4098+i*10,z)
for(let i=0;i<17;i++)plant(3786+i*10,-1784+i*.48,'tree')
for(let i=0;i<9;i++)plant(3892+i*9,-1263+i*1.3,'park')
// Green median, verge trees, lights and textured pedestrian surfaces.
// Skip the school axis and all junction mouths.
const sideSets=[
 [n,-1,[[3427,3646],[3690,3837],[3879,4131],[4172,4353]]],
 [s,1,[[3427,3646],[3690,4125],[4169,4353]]],
 [w,1,[[-1786,-1415],[-1343,-1327],[-1290,-1048]]],
 [w,-1,[[-1786,-1415],[-1343,-1048]]],
 [e,1,[[-1758,-1324],[-1249,-1048]]],
 [e,-1,[[-1758,-1324],[-1249,-1048]]]
]
export const avenueWalks=[]
const half=p=>p===w?10.8:p===e?7.7:6.3
for(const [p,side,runs] of sideSets){
 const y=half(p)
 for(const [lo,hi]of runs){
  if(hi-lo<19)continue
  const path=[]
  for(let m=lo+1;m<hi-1;m+=4)path.push(along(p,m,side*(y+4.21)).slice(0,2))
  avenueWalks.push(path)
  const clear=q=>p===s?[3825,3879].every(j=>Math.abs(j-q)>4):p===n?[3831,3885].every(j=>Math.abs(j-q)>4):true
  for(let q=lo+7,i=0;q<hi-4;q+=9,i++){
   if(!clear(q))continue
   const [x,z,a]=along(p,q,side*(y+2.18))
   const main=p===n||p===s
   if(i%4===1){
    lamps.push([x,z,a,side,main])
    pin([x,z],.19,9.3)
   }else plant(x,z,main&&i%3===0?'bloom':'tree')
  }
  for(let k=lo+3;k<hi-7;k+=10){
   if(!(clear(k)&&clear(k+6.4)&&clear(k+3.2)))continue
   const [x,z,a]=along(p,k+3.2,side*(y+.69))
   beds.push([x,z,a,6.5,side])
  }
 }
}
for(const [lo,hi] of [[3428,3643],[3693,3822],[3886,4126],[4174,4352]]){
 for(let x=lo+5;x<hi-3;x+=13.9)plant(x,(at(n,x)[1]+at(s,x)[1])*.5,'park')
}
for(const d of [-1,1]){
 for(const t of [22,42,60,80,101]){
  const [x,z]=portal(t*d,d===1?6:3-t*.048)
  plant(x,z,t===22?'bloom':'tree')
 }
}
for(let i=0;i<9;i++)plant(...portal(128+i*14,14.5+i*.48),i%4===0?'bloom':'tree')
for(const [p,q,side,id]of [[n,3722,-1,0],[s,3600,1,0],[n,4084,-1,0],[s,4201,1,0],[w,-1460,1,1],[w,-1283,-1,1],[n,3817,-1,2],[s,3901,1,2]]){
 const [x,z,a]=along(p,q,side*(half(p)+4.7))
 names.push([x,z,a,id]);pin([x,z],.12,3.65)
}
export function streetBeds(plant){
 for(const [x,z,a,b] of beds)for(let t=.4;t<b;t+=.57){
  const [u,v]=move(x,z,a,t-b*.5)
  plant(fixedRand(u,v)<.16?11:7,u,v,.88,.52,.18)
 }
 for(const [l,r]of medianSpans)for(let x=l+.49;x<r-.3;x+=.66){
  for(const p of [n,s]){
   const [u,v]=along(p,x,p===n?7.21:-7.21)
   plant(7,u,v,1.18,.79,.12)
  }
 }
}
const medianSpans=[[3428,3646],[3690,3823.6],[3832.4,3877.6],[3886.4,4129],[4170,4352]]
export const streetLights=lamps.map(([x,z,a,s,avenue])=>[...move(x,z,a,0,-s*(avenue?0:3.35)),avenue?8.85:8.1,23,1.12])
export const newStreet={bounds,roads,buildings,trees,blockers,drive}
export function newStreetMaterials(){
 const atlas=tex(1024,512,g=>{
  for(const [i,s,t]of [[0,'迈 瑞 大 道','MAIRUI DADAO'],[1,'陇 海 路','LONGHAI LU']]){
   const x=i*512
   g.fillStyle='#126393';g.fillRect(x,0,512,172)
   g.strokeStyle='#ccebdd';g.lineWidth=4;g.strokeRect(x+6,6,500,160)
   g.fillStyle='#fcf9e8';g.textAlign='center';g.textBaseline='middle'
   g.font='bold 76px "PingFang SC",sans-serif';g.fillText(s,x+256,62,463)
   g.font='bold 33px Arial';g.fillText(t,x+256,132,450)
  }
  g.fillStyle='#fff';g.fillRect(0,172,512,340)
  g.fillStyle='#333d43';g.fillRect(7,178,498,328)
  g.fillStyle='#ffc43b';g.fillRect(14,185,484,313)
  g.fillStyle='#2b3338';g.font='bold 122px "PingFang SC",sans-serif'
  g.fillText('学校路段',256,279,445)
  g.font='bold 104px "PingFang SC",sans-serif';g.fillText('减速慢行',256,417,442)
 },false)
 const asphalt=tex(256,256,c=>{
  c.fillStyle='#65696b';c.fillRect(0,0,256,256)
  for(let j=0;j<8400;j++){
   const t=fixedRand(j,188)
   c.fillStyle=fixedRand(j,79)>.5?'#ffffff27':'#00000026'
   c.fillRect(t*256,fixedRand(j,52)*256,1.6,1.6)
  }
 })
 return {newRoadSign:new T.MeshLambertMaterial({map:atlas,vertexColors:true,side:T.DoubleSide,emissiveMap:atlas,emissive:0xffffff,emissiveIntensity:.23}),
   newRoad:new T.MeshLambertMaterial({map:asphalt,vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-.32,polygonOffsetUnits:-1})}
}
// Sample the true width through each bend. Offset the paved edges below
// the road so there is only one visible surface at the two junctions.
function surface(){
 for(const {p,w:b}of roads){
  const major=p===n||p===s
  eachLine(p,(x,z,u,v,a,d)=>{
   patch('newRoad',(x+u)/2,major?0:-.006,(z+v)/2,d+1.84,b,a,0xffffff,[0,0,(d+1.84)/6,b/6])
  },false)
 }
 for(const [p,side,runs]of sideSets){
  for(const [lo,hi]of runs){
   const r=half(p)
   for(let q=lo;q<hi-.01;q+=12){
    const d=Math.min(12,hi-q)
    const [x,z,a]=along(p,q+d*.5,side*(r+2.99))
    patch('paving',x,.119,z,d/Math.max(Math.abs(cos(a)),Math.abs(sin(a)))+.25,6.04,a,0xf1ebdb,[0,0,d/4.12,1.46])
    const [u,v]=along(p,q+d*.5,side*(r+.063))
    box(u,.045,v,d*1.02+.05,.169,.16,0xbfb8ab,a,'build')
   }
  }
 }
 // South plaza splays out toward the road. The middle 25 m is
 // unobstructed all the way to the actual boundary of the campus.
 const lip=x=>along(n,x,-6.25).slice(0,2)
 poly('paving',[[portal(-20,0),portal(20,0),lip(3879.5),lip(3836.5)]],.024,0xf2eeeb,5)
 for(const sign of [-1,1]){
  const a=.066
  for(let o of [12.8,13.55,15.83]){
   const len=20.3+sign*o*.136
   const [x,z]=portal(sign*o,len/2)
   patch('paint',x,.046,z,o>15?.74:.31,len,a,0x8e8f8b)
  }
  for(let i=0;i<4;i++){
   const [x,z]=portal(sign*(15.5+.86*i),4.6)
   box(x,.387,z,.225,.83,.225,0x5b6565,a,'detail')
   box(x,.6,z,.235,.105,.235,0xe8be70,a,'detail')
  }
 }
 for(const x of [3828,3882]){
  const [u,v,a]=at(n,x+3),[X,Z]=at(s,x-3)
  patch('paving',(u+X)*.5,.02,(v+Z)*.5,4.4,hypot(X-u,Z-v)-12.38,a,0xfaf0d7,[0,0,1,3.6])
 }
 for(const [l,r]of medianSpans){
  for(let x=l;x<r;x+=12){
   const xx=Math.min(x+12,r)
   const edge=(p,k)=>along(p,k,p===n?6.37:-6.37).slice(0,2)
   const q=[edge(n,x),edge(n,xx),edge(s,xx),edge(s,x)]
   poly('lawn',[q],.118,0xbed190,5.7)
   for(const [i,j,o]of [[0,1,1],[3,2,-1]]){
    const [u,v]=q[i],[a,b]=q[j],len=hypot(u-a,v-b),ang=atan2(b-v,a-u)
    box((u+a)/2,.052,(v+b)/2,len+.03,.214,.167,0xd1c9b7,ang,'build')
    const [cx,cz]=move((u+a)/2,(v+b)/2,ang,0,o*.85)
    if(cityWide)continue
    box(cx,.359,cz,len+.04,.49,1.25,0x64793d,ang,'build')
    box(cx,.619,cz,len+.04,.15,1.29,0x90a94f,ang,'detail')
   }
  }
 }
 for(const [x,z,a,b]of beds){
  if(cityWide){box(x,.141,z,b,.092,.92,0x544333,a,'build');continue}
  box(x,.285,z,b,.335,.92,0x799044,a,'build')
  for(let i=0;i<5;i++){
   const [u,v]=move(x,z,a,(i-2)*1.26,0)
   const leaf=fixedRand(u,v)
   box(u,.462+leaf*.032,v,1.26,.094+leaf*.064,.89,leaf>.8?0xbd6b4c:leaf>.38?0x9db14d:0x7b9847,a,'detail')
  }
 }
}
function markings(){
 const junctions=p=>p===n?[3668,4151]:p===s?[3667,4146]:p===w?[-1392,-1363]:[-1300,-1270]
 const cross=(p,q)=>{
  const [x,z,a]=at(p,q),r=half(p)
  for(let j=-r+.49;j<r-.15;j+=.83){
   const [u,v]=move(x,z,a,0,j);patch('paint',u,.014,v,4.3,.44,a,white)
  }
 }
 for(const {p,w:b}of roads){
  const major=p===n||p===s,r=b/2,k=major?0:1
  const [j1,j2]=junctions(p),crossings=major?[j1-20,j1+20,j2-18,j2+18]:[j1-13,j2+13]
  if(p===n)crossings.push(3831,3885)
  if(p===s)crossings.push(3825,3879)
  for(const q of crossings)cross(p,q)
  const lanes=major?3:p===w?6:4
  for(let q=p[0][k]+1;q<p.at(-1)[k]-2;q+=4){
   if((major?(Math.abs(q-j1)<17||Math.abs(q-j2)<15):(q>j1-10&&q<j2+10))||crossings.some(t=>Math.abs(t-q)<4.16))continue
   const [x,z,a]=at(p,q)
   function mark(f,d,b,col){
    const [u,v]=move(x,z,a,0,f)
    patch('paint',u,.009,v,d,b,a,col)
   }
   for(const o of [-1,1])mark(o*(r-.38),4.11,.114,major&&o===(p===n?1:-1)?0xf6be45:0xf5eddf)
   if(!major)for(const o of [-1,1])mark(o*.16,4.032,.132,0xf6be45)
   if((q-p[0][k]-1)%8===0)for(let lane=1;lane<lanes;lane++){
    if(!major&&lane===lanes/2)continue
    mark(-r+lane*b/lanes,3.48,.132,white)
   }
  }
  if(major)for(const q of [j1+(p===n?32:-32),j2+(p===n?30:-30)]){
   const [x,z,a]=at(p,q),yaw=p===n?a+PI:a
   for(const side of [-1,0,1]){
    const [u,v]=move(x,z,yaw,0,side*b/3)
    patch('paint',u,.012,v,4,.226,yaw,white)
    for(const t of [-1,1]){
     const [X,Z]=move(u,v,yaw,1.325,t*.392)
     patch('paint',X,.012,Z,1.64,.222,yaw-t*.57,white)
    }
   }
  }
 }
}
// Low planted borders keep the stone, lattice gates and glazed spine
// readable along the approach. Their silhouettes undulate across the lawn.
function entryGardens(){
 for(let sign of [-1,1])for(let j=0;j<(sign===1?12:5);j++){
  const u=sign*(26+10.1*j),v=sign===1?10.1+.69*j:7.25-.4*j
  const [x,z]=portal(u,v)
  patch('ao',x,.011,z,13.5,6.2,.12,0xf6f3df)
  for(let i=0;i<6;i++){
   const q=fixedRand(u,i),rx=1.07+q*.61,rz=.96+q*.73,h=.51+q*.64
   const cx=u-4.15+1.72*i,cz=v+.59*cos(i+u)
   const pigment=[0x557032,0x456b2d,0x8b9b41,0x7c9237,0x93713e,0x577d33][Math.floor(q*6)]
   const point=(k,r,y)=>{
    const angle=k*PI/4
    const [a,b]=portal(cx+r*rx*cos(angle),cz+r*rz*sin(angle))
    return [a,y,b]
   }
   for(let k=0;k<8;k++){
    const knots=[[.82,-.04],[1,h*.42],[.74,h*.85],[0,h]]
    for(let f=0;f<3;f++)quad('detail',point(k,...knots[f]),point(k+1,...knots[f]),point(k+1,...knots[f+1]),point(k,...knots[f+1]),pigment,undefined,f===0?.48:.91)
   }
  }
 }
}
function lightPost(x,z,a,side,avenue){
 const m=avenue?0xb79155:0x7b8786
 const pos=(dx,y,dz=0)=>{const [u,v]=move(x,z,a,dx,dz);return [u,y,v]}
 const limb=(p,q,r,c=m,s=r,mat='lampPost')=>pole(...pos(...p),...pos(...q),r,c,6,s,mat)
 limb([0,.05],[0,.72],.248,m,.194)
 limb([0,.72],[0,8.25],.164,m,.087)
 if(avenue){
  // Petal-shaped lamp clusters seen along the avenue. Taper the tips,
  // keep their silhouette and give each a separate warm diffuser.
  for(let h of [.23,.61,.802,6.71,7.03,7.73])limb([0,h-.06],[0,h+.06],h<1?.217:.149,0xecd098)
  for(const [i,b,h]of [[0,0,8.56],[1,0,8.05],[-1,0,8.05],[.36,1,7.61],[-.36,-1,7.61]]){
   limb([0,6.82],[i*.84,h-.41,b*.65],.052)
   limb([i*.84,h-.41,b*.65],[i,h,b*.72],.055,m,.162)
   limb([i,h,b*.72],[i*1.18,h+.492,b*.81],.157,0xffefc0,.237,'glow')
   limb([i*1.18,h+.492,b*.81],[i*1.25,h+.778,b*.88],.237,0xfff4da,.016,'glow')
  }
 }else{
  limb([0,7.16],[0,8.1,-side*1.84],.08)
  limb([0,8.1,-side*1.84],[0,8.26,-side*3.3],.079)
  box(...pos(0,8.21,-side*3.35),.358,.174,1.124,0x556578,a,'lampPost')
  box(...pos(0,8.12,-side*3.35),.28,.056,.996,0xfff5ca,a,'glow')
 }
}
function streetSigns(){
 for(let [x,z,a,id]of names){
  const warn=id===2
  if(warn)a+=PI/2
  const b=warn?1.97:3.27,h=warn?1.29:1.06,uv=warn?[.004,.008,.496,.656]:[id*.5+.002,.668,id*.5+.498,.997]
  pole(x,0,z,x,3.4,z,.094,dark,7,.061,'lampPost')
  box(x,3.02,z,b+.12,h+.103,.125,dark,a,'lampPost')
  for(const side of [-1,1])wall('newRoadSign',...move(x,z,a,0,.074*side),a+(side<0?PI:0),b,3.02-h/2,h,0xffffff,uv)
 }
}
function shed({x,z,b,d,a,f,tone}){
 const col={blue:0x417da7,rust:0xac6952,grey:0x97a2a4,light:0xced7cf}[tone]
 const part=(u,y,v,B,h,D,c,m='build')=>{const [X,Z]=move(x,z,a,u,v);box(X,y,Z,B,h,D,c,a,m)}
 const pt=(u,y,v)=>{const [X,Z]=move(x,z,a,u,v);return [X,y,Z]}
 part(0,f*.5-.07,0,b,f+.14,d,0xc9c8c1)
 for(let k of [-1,1]){
  const v=(d/2+.34)*k
  quad('roof',pt(-b*.5-.45,f,v),pt(b*.5+.45,f,v),pt(b*.5+.45,f+.72,0),pt(-b*.5-.45,f+.72,0),col)
  part(0,f-.27,v,b+.7,.65,.25,col)
  part(0,f*.72,v-k*.306,b-.26,f*.18,.24,0x506875)
  part(0,.43,v-k*.27,b,.87,.16,0x8c918d)
  const bays=Math.max(3,Math.round(b/8))
  for(let i=0;i<bays;i++){
   const u=b*((i+.5)/bays-.5)
   part(u,f*.498,v-k*.17,.39,f,.42,light)
   if(i%3===1){
    part(u,2.15,v,4.6,4.44,.48,0x4b5253)
    part(u,2.13,v+.27*k,4.2,4.27,.09,0xa8aaa3)
    part(u,4.5,v+1.33*k,5.02,.25,2.76,col)
   }
  }
  const u=b*k/2
  part(u,f+.33,0,.29,.88,d+.18,col)
  part(u,f*.69,0,.22,1.51,d*.85,0x628293)
 }
}
function greenhouse(x,z,a,b,d){
 const pt=(u,y,v)=>{const [X,Z]=move(x,z,a,u,v);return [X,y,Z]}
 const rim=(j,v)=>pt(b*.5*cos(j*PI/8),.12+2.92*sin(j*PI/8),v)
 for(let j=0;j<8;j++){
  quad('build',rim(j,-d/2),rim(j+1,-d/2),rim(j+1,d/2),rim(j,d/2),j%2?0xd5d8cd:0xc7d3ce)
  for(const k of [-d/2,d/2])quad('build',rim(j,k),rim(j+1,k),pt(0,0,k),pt(0,0,k),light)
 }
}
const hotHouses=[[4129,-1824,0,9,62],[4142,-1824,0,9,62],[4250,-1828,-1.04,9,51],[4256,-1795,1.56,7,25],[4259,-1745,1.5,7,35]]
for(const [x,z,a,b,d]of hotHouses)buildings.push([rect(x,z,b,d,a),3.04,'田间棚舍'])
for(const k of [-1,1])line(portal(k*15.5,4.6),portal(k*18.08,4.6),.133,.84)
function rural(){
 // Warehouse courts and low, offset roof lines of the village.
 for(const [x,z,b,d,a]of [
  [3861,-1929,441,6,-.016],[3588,-1932,306,5,-.008],[3726,-1871,4,106,-.027],[3912,-1880,4,149,-.78],
  [3542,-1808,219,104,.123],[3546,-1192,117,8,.09],[3535,-1104,135,6,.05],[3609,-1173,6,190,.092],
  [3522,-1254,165,6,.047],[3739,-1222,99,4,.098],[3969,-1172,271,7,.108],[4106,-1174,6,157,.074],
  [4245,-1144,172,65,.112],[4312,-1083,74,49,.104]
 ]){
  patch('paving',x,-.011,z,b,d,a,0xb5b5a7,[0,0,b/7,d/7])
 }
 for(const [i,o]of blocks.entries()){
  const {ring,x,z,b,d,a,f,style,tone}=o
  if(style==='shed')shed(o)
  else outerBuilding(ring,f,f>4?'tower':'block',8710+i,[tone,-1,f<=4?[x,z,b,d,a]:null])
 }
 for(const args of hotHouses)greenhouse(...args)
 // Alternate planted and unplanted plots. Only boundary rows have
 // independent trunks. Distant rows share a terrain texture.
 for(const [x,z,b,d,a,j,c]of [
  [3525,-1595,177,202,-.069,12,0xc2cb88],[3539,-1712,159,24,.08,14,0x9aa766],
  [4272,-1581,139,196,.057,10,0xb4c580],[4272,-1399,137,92,.122,15,0xf6cc88],
  [4272,-1214,154,38,.087,7,0xc9bf78],[3816,-1153,173,36,.06,20,0xbecd75],
  [4050,-1865,108,175,-.03,10,0x96bb72],[4268,-1850,143,211,-.035,11,0xc4cb87],
  [3778,-1271,147,41,.18,17,0xc0c783],[3927,-1229,86,48,.17,12,0xb7b876]
 ]){
  for(let i=0;i<j;i++){
   const [u,v]=move(x,z,a,((i+.5)/j-.5)*b)
   patch('lawn',u,-.014,v,b/j-.69,d,a,i%3===0?0xc1b577:c,[0,0,b/j/5,d/4])
  }
 }
 // Retain the open drainage ditch southwest of the junction.
 poly(cityWide?'nhPond':'solid',[lake],.005,0x446e69)
 eachLine(lake,(x,z,u,v,a,d)=>{
  box((x+u)/2,.054,(z+v)/2,d+.15,.264,.53,0x908b73,a,'build')
  box((x+u)/2,.997,(z+v)/2,d+.03,.082,.095,dark,a,'build')
  box((x+u)/2,.51,(z+v)/2,d+.03,.057,.079,dark,a,'detail')
  for(let i=0,n=Math.ceil(d/4.5);i<n;i++){
   const [X,Z]=move(x,z,a,i*d/n)
   box(X,.585,Z,.135,1.02,.151,dark,a,'build')
  }
 })
}
export function buildNewStreet(){
 rural()
 surface()
 entryGardens()
 markings()
 for(const a of lamps)lightPost(...a)
 streetSigns()
}
