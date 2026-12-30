// Local origin: south entry centre. Metres east and south, positive yaw clockwise.
import {cityWide} from './jt-mode.js'
import * as T from 'three'
import {tex,poly,quad,wall,box,patch,pole,move,eachLine,cos,sin,PI,hypot} from './geom.js'
import {sports,buildSports,sportsMaterials} from './newSports.js'
const A=.066, N=A-PI/2, at=(x,z)=>move(3860,-1380,A,x,z)
const Q=(x,y,z)=>{const [u,v]=at(x,z);return [u,y,v]}
const rect=(x,z,w,d)=>[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]].map(p=>at(...p))
const circle=(x,z,w,d=w,n=64,shift=0)=>Array.from({length:n},(_,i)=>at(x+w*cos(2*i*PI/n+shift),z+d*sin(2*i*PI/n+shift)))
const B=(x,y,z,w,h,d,c,a=0,m='solid')=>box(...Q(x,y,z),w,h,d,c,A+a,m)
const P=(x,y,z,w,d,c,m='solid',a=0,scale=4)=>patch(m,...Q(x,y,z),w,d,A+a,c,[0,0,w/scale,d/scale])
const W=(m,x,z,a,w,y,h,c=0xffffff,uv)=>wall(m,...at(x,z),a+A,w,y,h,c,uv)
const pipe=(x,y,z,u,k,v,r,c,n=7,t=r,m='solid')=>pole(...Q(x,y,z),...Q(u,k,v),r,c,n,t,m)
const grey=0x434653,cream=0xf7eee1,brick=0xb57569,granite=0x905849,blue=0x204059,metal=0x505863
const boundary=[[-167,-380],[256,-380],[256,4],[20,0],[-20,0],[-167,-10]].map(p=>at(...p))
const buildings=[...sports.buildings],trees=[...sports.trees],fields=[...sports.fields],blockers=[...sports.blockers]
const hit=(x,z,u,v,r,h,kind='pole')=>blockers.push([...at(x,z),...at(u,v),r,h,kind])
const blocks=[
 ['图书综合楼',0,-94,44,39,9,'axis'],
 ['西南院南翼',-87,-71,71,16,5,'lab'],['西南院北翼',-87,-122,71,16,5,'lab'],
 ['西南院东翼',-59.5,-96.5,16,35,5,'lab'],['科创楼',-81,-181,60,48,5,'lab'],
 ['食堂',0,-296,54,63,3,'food'],
 ...[-83,-138,-193].map((z,i)=>['教学楼 · '+(i+1),79,z,87,18,5,'class']),
 ...[-251,-296,-341].flatMap((z,i)=>[-1,1].map(s=>[(s<0?'西':'东')+'宿舍 · '+(i+1),s*84,z,84,16,6,'dorm']))
]
const rise=type=>type==='axis'?4.32:type==='food'?5:type==='dorm'?3.4:4.0
for(const [name,x,z,w,d,f,type] of blocks)buildings.push([rect(x,z,w,d),f*rise(type)+1.6,name])
for(const s of [-1,1]){
 buildings.push([rect(s*13,-1,8,5),4.1,'南门门房'])
 hit(5.4*s,0,8.9*s,0,.53,2.2,'wall')
}
buildings.push([circle(89,-33,32,22),15.3,'椭圆交流厅'])
// Stop at the curb around the lettered stone. The pond behind
// the hall and the entry pool both have non-passable stone edges.
const pond=[...Array(96)].map((_,i)=>{
 const a=i*PI/48,r=1+.17*sin(5*a)
 return at(19*r*cos(a),-194+24*r*sin(a))
})
const pool=circle(0,-32,12.6)
fields.push([pool,'#407e83'],[pond,'#468584'])
for(const c of [pool,pond])eachLine(c,(x,z,u,v)=>blockers.push([x,z,u,v,.19,.62,'wall']))
const lawns=[
 [-78,-27,102,27],[49,-24,30,26],[0,-53,43,8],[-90,-96,34,22],[-82,-145,63,12],[-84,-218,64,13],
 ...[-1,1].flatMap(s=>[[s*39,-89,9,75],[s*23,-193,5,95],[s*83,-272,76,14],[s*83,-318,76,14],[s*83,-363,83,11],[s*21,-142,16,18]]),
 ...[-110,-165,-219].map(z=>[79,z,76,22])
]
for(const [x,z,w,d] of lawns)fields.push([rect(x,z,w,d),'#417a60'])
const tree=(x,z,type='park')=>trees.push([type,...at(x,z)])
for(const [x,z,w,d] of lawns){
 const n=Math.max(1,Math.floor(w/10))
 for(let i=0;i<n;i++)for(let j=0;j<(d>16?2:1);j++){
  const u=x+w*((i+.5)/n-.5),v=z+(d>16?(j-.5)*d*.65:0)
  if(Math.abs(u)<16&&z> -144)continue
  tree(u,v,(i+j)%4===1?'bloom':'tree')
 }
}
for(const x of [-162,-132,-32,30,129,253])for(let z=-366;z< -14;z+=10.6){
 if(x===-162&&Math.abs(z+147)<10||x===-32&&z> -42||x===30&&z> -45||x===129&&z> -60)continue
 tree(x,z,Math.abs(x)<37?'bloom':'tree')
}
for(let i=-153;i<250;i+=8.7)tree(i,-374,'tree')
for(let x=-157;x<250;x+=8)if(Math.abs(x)>26)tree(x,x<0?-13:-3)
export const pineGroups=[[2,-33,1],[-3.4,-34,.77]]
export const gardenBushes=[]
for(const [x,z,s] of pineGroups)for(let i=0;i<6;i++){
 const u=x+cos(i*2.4)*(3-i*.28),v=z+sin(i*2.4)*1.5,h=(3.17+i*.51)*s
 for(let j=0;j<8;j++)gardenBushes.push([...at(u+.72*cos(j*2.4),v+.58*sin(j*2.4)),h-.16,1.75,.96])
}
for(const [x,z,w,d] of lawns)if(d>8)for(const side of [-1,1])
 for(let i=.95;i<w-.91;i+=.55)gardenBushes.push([...at(x-w*.5+i,z+side*(d/2-.71)),.028,1.2,.89])
const lights=[]
for(let s of [-1,1])for(let z=-48;z>=-356;z-=23){
 let x=s*33.45;lights.push([x,z,s]);hit(x,z,x,z,.12,5)
}
for(let s of [-1,1])for(let z of [-16,-37,-51]){
 lights.push([s*20.5,z,s]);hit(s*20.5,z,s*20.5,z,.12,5)
}
const spot=(name,x,z,ang,dist,tilt,h,u,v,yaw)=>({name,view:[...at(x,z),N+ang,dist,tilt,h],walk:[...at(u,v),N+yaw]})
export const campusLights=lights.map(([x,z,s])=>[...at(x-s*1.55,z),5.46,14,1.02])
export const newPlan={boundary,buildings,trees,fields,blockers,spots:[
 spot('迈瑞大道南门',0,-6,0,34,.137,4.9,0,12,0),
 spot('校名石与主楼',0,-34,0,20,.126,5.52,0,-14,0),
 spot('教学楼',77,-82,.38,63,.34,8.3,60,-59,.49),
 spot('椭圆交流厅',89,-33,.67,58,.29,6.7,53,-11,1),
 spot('梨花池',0,-191,.14,47,.49,3.4,1,-159,0),
 ...sports.spots,
 spot('宿舍与食堂',-8,-276,.47,98,.54,8,3,-243,0)
]}
const tile=(x,y,w,h)=>[(x+1)/2048,1-(y+h-1)/2048,(x+w-1)/2048,1-(y+1)/2048]
export function newMaterials(){
 const glass=tex(1024,512,(g,w,h)=>{
  let n=7341;const r=()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)
  for(let j=0;j<2;j++)for(let i=0;i<4;i++){
   g.save();g.translate(i*256,j*256)
   g.fillStyle='#263e49';g.fillRect(0,0,256,256)
   for(let k=0;k<4;k++){
    let x=k*64
    const a=g.createLinearGradient(0,0,35,250)
    a.addColorStop(0,'#102335');a.addColorStop(.12,['#526d80','#455d70','#7895a1'][Math.floor(r()*3)]);a.addColorStop(.87,'#243948');a.addColorStop(1,'#1d2b3a')
    g.fillStyle=a;g.fillRect(x+2,2,60,252)
    if(r()>.68){g.fillStyle='#eae3be56';g.fillRect(x+3,5,r()*47+8,238)}
    g.fillStyle='#9fb6bd';g.fillRect(x,2,1,252)
    g.fillStyle='#273844';g.fillRect(x,70,64,6);g.fillStyle='#bacbd0';g.fillRect(x,71,64,1.5)
   }
   g.restore()
  }
 })
 const letters=tex(2048,2048,g=>{
  function label(str,x,y,width,size,ink){
   g.fillStyle=ink;g.font='bold '+size+'px STKaiti, KaiTi, "Kaiti SC", "Songti SC", serif';g.textAlign='center';g.textBaseline='middle'
   g.shadowColor='#471611a8';g.shadowOffsetX=4;g.shadowOffsetY=6;g.shadowBlur=3
   g.fillText(str,x,y,width)
  }
  label('安徽省砀山中学',1024,157,1960,262,'#be211e')
  for(const [i,s]of [...'砀山中学'].entries())label(s,230+(i%2?12:-16),550+i*416,399,407,'#f22722')
  
  label('安徽省砀山中学',1230,927,1485,193,'#fff0bc')
 },false)
 const stone=tex(512,256,g=>{
  const grd=g.createLinearGradient(0,0,0,256);grd.addColorStop(0,'#f1cc88');grd.addColorStop(1,'#b07849');g.fillStyle=grd;g.fillRect(0,0,512,256)
  for(let i=0;i<6200;i++){
   g.fillStyle=i%2?'#fff6bc29':'#5c311624'
   g.fillRect((i*83.291)%512,(i*i*.661)%256,1+i%9,1.3)
  }
 })
 const make=(map,opts={})=>new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true,...opts})
 return {...sportsMaterials(),nhGlass:make(glass,{emissive:0xffcf88,emissiveMap:glass,emissiveIntensity:.12}),
 nhInk:make(letters,{alphaTest:.36,emissive:0xffffff,emissiveMap:letters,emissiveIntensity:.55}),
 nhRock:make(stone),nhPond:make(null,{emissive:0x0e3336,emissiveIntensity:.58})}
}
function cornice(x,z,w,d,h){
 B(x,h+.13,z,w+1.5,.31,d+1.5,cream);B(x,h+.43,z,w+2,.35,d+2,grey)
 const ring=(r,y)=>[[1,1],[-1,1],[-1,-1],[1,-1]].map(([i,j])=>Q(x+i*(w/2+r),y,z+j*(d/2+r)))
 const p=ring(1.4,h+.6),q=ring(-1.15,h+1.61)
 for(let i=0;i<4;i++)quad('roof',p[i],p[(i+1)%4],q[(i+1)%4],q[i],grey)
 B(x,h+1.58,z,w-2.2,.16,d-2.2,0x999898)
}
function schoolBlock([name,x,z,w,d,f,type]){
 const hh=rise(type),H=f*hh,tower=type==='axis',hall=type==='food',dorm=type==='dorm',room=type==='class'
 B(x,H/2,z,w,H,d,cream,0,'build')
 B(x,hh*.5,z,w+.15,hh,d+.15,brick)
 // Recessed bands, separate spandrels and fins on all four elevations.
 for(let k=0;k<4;k++){
  const a=k*PI/2,width=k%2?d:w,edge=k%2?w/2:d/2,pt=(t,b)=>move(x,z,a,t,edge+b)
  function panel(t,y,b,m,h,depth,c,mat='solid'){const [u,v]=pt(t,b);B(u,y,v,m,h,depth,c,a,mat)}
  if(width<22){
   panel(0,H*.5,.1,3.46,H,.32,brick)
   W('nhGlass',...pt(0,.28),a,2.71,.92,H-1.72,0x92c2cf,[0,0,.25,f/2])
   continue
  }
  const sections=tower&&k===0?[[-13.1,15.7,4],[13.1,15.7,4]]:[[0,width-2,Math.round((width-2)/(room?8.35:4.7))]]
  for(let [center,len,n]of sections){
   const span=len/n
   panel(center,H*.5,.093,len,H-.26,.21,tower||hall||!dorm?brick:0xc9877c)
   for(let j=0;j<f;j++){
    let gy=j*hh+.89,height=hh-1.49
    const tx=(j%4)/4
    W('nhGlass',...pt(center,.245),a,len,gy,height,0xffffff,[tx,0,tx+n*(room?.5:.25),.5])
    panel(center,gy-.09,.31,len,.155,.25,room||dorm?cream:granite)
    panel(center,gy+height+.11,.35,len,.17,.38,0xe7d9cb,'detail')
    if(room||dorm){
     panel(center,(j+1)*hh-.22,.45,len+.54,.45,.69,cream)
     if(k===2||dorm){
      panel(center,gy+.02,1.06,len,.095,.09,metal,'detail')
      for(let i=0;i<n*2;i++)panel(center-len/2+span*i/2,gy-.31,1.06,.065,.78,.07,metal,'detail')
      panel(center,j*hh+.26,.83,len,.39,.91,cream)
     }
    }
   }
   for(let j=0;j<=n;j++){
    const t=center+(j/n-.5)*len
    panel(t,H/2,.46,room?1.36:dorm?.59:.98,H,.81,cream)
    if(room&&j<n)panel(t+span*.5,H/2,.43,.32,H,.49,cream)
   }
  }
  if(k===0&&!tower){
   panel(0,1.95,.93,6.9,3.9,.85,granite)
   W('nhGlass',...pt(0,1.38),a,6.3,.05,3.41)
   panel(0,3.83,2.2,8.6,.46,4.3,cream)
   for(let s of [-1,1])panel(s*3.57,1.81,3.78,.38,3.69,.38,brick)
  }
 }
 cornice(x,z,w,d,H)
 // Vertical mullions of the glazed central spine and the overhanging porch.
 if(tower){
  const v=z+d/2
  B(x,H*.5,v+.34,10.7,H,.67,blue)
  W('nhGlass',x,v+.71,0,10.5,.06,H-.19,0x8eabba,[.5,0,1,3])
  for(let i=-3;i<=3;i++)B(i*1.51,H*.5,v+.79,.072,H,.12,metal)
  for(let j=0;j<=f*2;j++)B(0,j*hh/2,v+.8,10.7,.062,.082,metal)
  W('nhInk',0,v+.91,0,5.26,16.6,21.7,0xffffff,tile(0,348,460,1690))
  B(0,2.65,v+1,17.2,5.3,1.1,granite)
  W('nhGlass',0,v+1.6,0,15.6,.57,4.4)
  for(let j=0;j<9;j++)B(0,.065+j*.116,v+10.8-j*.45,13.2,.15,.55,0xdfcdba)
  for(let s of [-1,1])for(let j=0;j<3;j++){
   B(s*7,3,v+2.5+j*2.5,.86,6,.87,brick)
   B(s*7,1.17,v+2.5+j*2.5,1,1.26,1,granite)
  }
  B(0,.53,v+4.25,16,1.07,7.54,cream)
  cornice(0,v+4,18,8,5.75)
  for(let j=-2;j<=2;j++)B(j*2.62,5.63,v+7,.82,.12,.82,0xffe5af,0,'glow')
  B(0,H+1.68,z,28,.22,23,0x5a5f63)
  for(let j=-2;j<=2;j++)B(j*4,H+2.7,z-6,3.2,1.91,4,0xd5d2cc)
 }else{
  if(d<30)for(let i=-1;i<=1;i++){
   const u=x+i*w*.28
   B(u,H+1.89,z,12,.46,5.1,0xe8e4db)
   for(let j=-2;j<=2;j++)B(u+j*2.24,H+2.17,z,2.08,.103,4.51,0x536e81)
  }
 }
 patch('ao',...Q(x,.003,z),w*1.7,d*1.82,A,0xffffff)
}
function entrance(){
 // Twin gatehouses with inset dark lintels. Leave the retractable gates
 // folded against the piers so there is a clear walking line.
 for(const s of [-1,1]){
  const x=s*13
  B(x,1.78,-1,8,3.65,5,cream)
  B(x,.47,-1,8.16,.93,5.19,0xa09891)
  for(let k=0;k<4;k++){
   const a=k*PI/2,d=k%2?4:2.5
   W('nhGlass',...move(x,-1,a,0,d+.115),a,k%2?4:6.9,1.12,1.83,0xcedded,[0,0,.4,.5])
   for(let i of [-1,1]){
    const [u,v]=move(x,-1,a,i*((k%2?4:6.9)/2+.07),d+.14)
    B(u,1.51,v,.185,3,.27,cream,a)
   }
  }
  B(x-s*2.36,1.54,1.64,1.6,3.06,.12,metal)
  W('nhGlass',x-s*2.36,1.717,0,1.43,.12,2.86)
  B(x-s*1.91,1.48,1.83,.046,.65,.084,0xe5d4bf)
  B(x,3.28,-1,9,.46,6.16,brick)
  B(x,3.55,-1,9.45,.18,6.65,0xfff8e4)
  B(x,3.9,-1,9.59,.58,6.7,grey)
  B(x,4.23,-1,9.8,.135,6.79,metal)
  B(x,3.15,1.98,6.2,.06,.08,0xffdfa2,0,'glow')
  B(7.42*s,1.04,0,3.3,2.08,1.2,0x764237)
  B(7.42*s,2.09,0,3.52,.116,1.34,granite)
  for(let j=0;j<4;j++)B(7.42*s,.51+j*.42,.607,3.31,.019,.023,0x4f3229)
  for(let i=0;i<=14;i++){
   const x=s*(5.86-i*.167)
   for(let t of [-1,1]){
    pipe(x,.13,t*.23,x,1.74,t*.23,.035,0x969fa0)
    if(i<14)pipe(x,.4,t*.28,x-s*.16,1.42,t*.28,.021,metal)
   }
   B(x,1.74,0,.096,.105,.59,0xd9e1dc)
  }
  B(s*3.38,.85,0,.38,1.67,.74,metal)
  B(s*3.38,1.39,.389,.23,.22,.027,0xf98259,0,'glow')
  for(let i=0;i<4;i++){
   const u=s*(5+i*2.51)
   pipe(u,0,4,u,.81,4,.095,metal)
   pipe(u,.62,4,u,.72,4,.102,0xffd393,8,.102,'glow')
  }
 }
 P(0,.006,-32,43,55,0xf5f5ee,'walk',0,2.7)
 for(let x of [-18,18])P(x,.014,-32,.73,55,0x787c7e)
 for(let z=-5;z>=-58;z-=4)P(0,.015,z,36,.072,0xc3c3c1)
 for(const [r,h,c,m]of [[19,.025,0xa5afb0],[18.4,.029,0xe9e4d8],[15.9,.045,0x777b78],[15.5,.052,0xedebdf],[13.2,.23,0x485459],[12.65,.245,0x347578,'nhPond'],[9.2,.34,0xdcd8c4],[8.8,.56,0x59763d],[7.6,.59,0x96a858]]){
  poly(m||'solid',[circle(0,-32,r)],h,c)
 }
 for(let i=0;i<64;i++){
  const t=PI*i/32
  B(12.91*cos(t),.14,-32+12.91*sin(t),1.31,.3,.61,0x454e4e,t+PI/2)
  B(8.85*cos(t),.27,-32+8.85*sin(t),.94,.55,.32,0x5f7244,t+PI/2)
  B(14.67*cos(t),.066,-32+14.67*sin(t),.058,.019,2.4,0x9a938d,t+PI/2)
 }
 // Cut, battered limestone with a broad front face for the calligraphic name.
 const p=[[-6.9,.61],[-7.16,1.36],[-6.19,2.77],[-5.08,3.06],[-1.11,3.18],[1.53,3.09],[4.92,3.23],[6,2.76],[7.17,1.47],[6.95,.61]]
 for(let i=0;i<p.length-1;i++){
  const [x,h]=p[i],[u,k]=p[i+1]
  quad('nhRock',Q(x,h,-28.7),Q(u,k,-28.7),Q(u*.95,k,-30.97),Q(x*.95,h,-30.97),0xffe6c5)
  if(i<1||i>7)continue
  for(let z of [-28.7,-30.97]){
   const t=z===-28.7?1:.95
   quad('nhRock',Q(x*t,.55,z),Q(u*t,.55,z),Q(u*t,k,z),Q(x*t,h,z),0xffffff,[(x+7)/14,0,(u+7)/14,1])
  }
 }
 W('nhInk',0,-28.61,0,11.04,1.04,1.78,0xffffff,tile(0,0,2048,320))
 // Sculpted pines behind the stone.
 for(const [x,z,s] of pineGroups){
  pipe(x,.46,z,x+.46,4.85*s,z,.245,0x664e38,9,.115)
  for(let j=0;j<6;j++){
   const u=x+cos(j*2.4)*(3-j*.28),v=z+sin(j*2.4)*1.5,h=(3.17+j*.51)*s
   pipe(x+.3,h-1,z,u,h,v,.1,0x685037,6,.054)
   if(!cityWide)for(let k=0;k<5;k++)pipe(u+.76*cos(1.3*k),h,v+.62*sin(1.3*k),u,h+.58,v,1.17,0x30542c+k*0x040502,8,.43)
  }
 }
}
function music(){
 const e=(a,y,r=1)=>Q(89+32*r*cos(a),y,-33+22*r*sin(a))
 // Vertical warm-white blades float past a recessed oval curtain wall.
 for(let i=0;i<160;i++){
  const t=i*PI/80,u=(i+1)*PI/80,h=a=>4.72-2.48*Math.cos(a*2-.4)
  quad('nhGlass',e(t,.04,.955),e(u,.04,.955),e(u,13.86,.955),e(t,13.86,.955),0xc6d9dd,[0,0,.12,1])
  quad('solid',e(t,h(t),.985),e(u,h(u),.985),e(u,14.2,.985),e(t,14.2,.985),0xe8ddc7)
  const a=Math.atan2(32*sin(t),22*cos(t))
  B(89+32*cos(t),(14.2+h(t))*.5,-33+22*sin(t),1.36,14.2-h(t),.293,0xfff7e3,a)
  quad('build',e(t,14.22,1.026),e(u,14.22,1.026),e(u,14.91,.69),e(t,14.91,.69),cream)
 }
 poly('roof',[circle(89,-33,22.6,15.75)],14.8,0x8daab8)
 for(let j=-10;j<=10;j++){
  B(89+j*2,14.83,-33,.124,.18,30.3*Math.sqrt(1-j*j/121),cream)
  B(89,14.88,-33+j*1.4,43.3*Math.sqrt(1-j*j/121),.15,.122,cream)
 }
 for(let s of [-1,1])B(89+s*4.7,1.77,-10.54,.33,3.54,.34,cream)
 B(89,3.65,-11.74,11.9,.37,4.28,cream)
}
function garden(){
 for(const [x,z,w,d] of lawns){
  P(x,.033,z,w,d,0xedffd8,'lawn',0,6)
  for(let s of [-1,1]){
   B(x,.074,z+s*d/2,w,.15,.24,0xc4bcab)
   B(x+s*w/2,.074,z,.24,.15,d,0xc4bcab)
   if(!cityWide&&d>8)B(x,.38,z+s*(d/2-.71),w-1.69,.73,1.12,0x547432)
  }
 }
 poly('nhPond',[pond],.052,0x619592)
 eachLine(pond,(x,z,u,v,a,d,i)=>{
  box((x+u)/2,.125,(z+v)/2,d+.11,.37,.6,0x9e9486,a)
  if(i%5===0)pole(x,.03,z,x,.4+(i%7)*.079,z,.87,0x716e63,6,.45)
 })
 const x=0,z=-196
 poly('solid',[circle(x,z,5,5,6)],.49,0xa49076)
 for(let i=0;i<6;i++){
  const a=i*PI/3,b=a+PI/3
  pipe(x+3.45*cos(a),.16,z+3.45*sin(a),x+3.45*cos(a),4.33,z+3.45*sin(a),.19,0x4e3329,8)
  for(let k=0;k<8;k++){
   const R=(angle,l)=>Q(x+(5.38-l*.53)*cos(angle),4.19+.044*l*l,z+(5.38-l*.53)*sin(angle))
   quad('roof',R(a,k),R(b,k),R(b,k+1),R(a,k+1),0x434952)
   pole(...R(a,k),...R(a,k+1),.097,grey)
  }
  quad('roof',Q(x,7.5,z),Q(x,7.5,z),Q(x+1.18*cos(a),7,z+1.18*sin(a)),Q(x+1.18*cos(b),7,z+1.18*sin(b)),grey)
 }
 pipe(0,6.97,z,0,8.07,z,.29,0x2b323c,8,.045)
 // Red open-line pear blossom sculpture on the north terrace.
 for(let i=0;i<105;i++){
  const f=j=>{const a=j*PI/52.5,r=3.6+.9*sin(a*5);return Q(r*cos(a),4.65+r*sin(a),-151+.48*sin(3*a))}
  pole(...f(i),...f(i+1),.36,0xd62125,8)
 }
 B(0,.39,-151,9,.78,2.8,0x7c7972)
 for(let i of [-1,1])for(let j of [-1,1])B(i*4.5,.041,-151+j*5,8.3,.1,.28,0x686469)
 for(const [x,z,s]of lights){
  pipe(x,.05,z,x,5.3,z,.094,0x3c5366,6,.057)
  pipe(x,5,z,x-s*1.48,5.53,z,.051,metal)
  B(x-s*1.55,5.53,z,.81,.115,.3,metal)
  B(x-s*1.55,5.46,z,.69,.044,.255,0xffeaaa,0,'glow')
 }
}
hit(-4.52,-151,4.52,-151,1.28,.89,'wall')
const fence=[[-20,0],[-167,-10],[-167,-380],[256,-380],[256,4],[20,0]]
// West parking canopies and glazed pedestrian bridges.
function accessories(){
 for(let s of [-1,1])for(let i=0;i<2;i++){
  const x=-153+i*10,z=-152+s*79
  B(x,3.01,z,9.27,.23,119,0x3c5368)
  for(let k=-58;k<=58;k+=2)B(x,3.15,z+k,9.36,.095,.065,0xb5bfc3)
  for(let k=-56;k<=56;k+=8)B(x,1.55,z+k,.22,3.07,.22,metal)
 }
 for(let z of [-110.5,-165.5,-222,-273.5,-318.5]){
  for(let x of z> -200?[42,116]:[-117,-48,48,117]){
   const length=z===-222?43:z> -200?38:31
   B(x,4.5,z,4.7,.44,length,brick);B(x,7.79,z,4.74,.31,length,cream)
   for(let i of [-1,1])W('nhGlass',x+i*2.22,z,-PI*.5*i,length,4.74,2.91,0xffffff,[0,0,length/16,.5])
  }
 }
 for(let s of [-1,1]){
  const x=18.57*s
  B(x,1.16,0,3.05,2.32,.29,0x6e5042)
  W('nhInk',x,.165,0,2.98,.87,.46,0xffffff,tile(470,781,1550,279))
 }
 eachLine(fence.map(p=>at(...p)),(x,z,u,v,a,d)=>{
  const m=(x+u)/2,n=(z+v)/2
  box(m,.27,n,d,.56,.53,brick,a)
  for(let y of [.69,1.97])box(m,y,n,d,.072,.094,metal,a)
  const count=Math.ceil(d/5)
  for(let j=0;j<count;j++){
   let [p,q]=move(x,z,a,d*j/count)
   box(p,1.09,q,.46,2.18,.46,brick,a);box(p,2.23,q,.61,.16,.59,cream,a)
   for(let k=1;k<12;k++){
    let [w,b]=move(p,q,a,k*d/count/12)
    wall('detail',w,b,a,.038,.52,1.52,metal)
   }
  }
 },false)
}
for(let i=1;i<fence.length;i++)hit(...fence[i-1],...fence[i],.29,2.28,'wall')
for(let s of [-1,1]){
 hit(17*s,0,20*s,0,.31,2.36,'wall')
 hit(3.16*s,0,5.88*s,0,.31,1.86,'wall')
 for(let i=0;i<4;i++)hit(s*(5+i*2.51),4,s*(5+i*2.51),4,.1,.8)
 for(let j=0;j<2;j++)for(let k=-56;k<=56;k+=8)hit(-153+10*j,-152+79*s+k,-153+10*j,-152+79*s+k,.13,3.1)
}
export function buildNew(){
 for(const b of blocks)schoolBlock(b)
 music();garden();entrance();accessories();buildSports()
}
