// Former Dangshan High School · street frontage and surrounding blocks.
// Coordinates are in the town's common metre system. See 老砀中街区校绘.md.
import * as T from 'three'
import {oldSchoolBlocks} from './additional.js'
import g from './oldStreet.json' with {type:'json'}
import {box,pole,tex,move,eachLine,poly,patch,wall,quad,PI,atan2,cos,sin,hypot} from './geom.js'
import {outerBuilding} from './outerbuild.js'
const white=0xffffff,metal=0x44565d,stone=0xb0a58c
const names=['东苑书店','海天书店','文具百货','手工面馆','早餐铺','香酥烧饼','眼镜','打字复印','面包房','水果店','小卖部','米线','文体用品','奶茶','牛肉汤','水饺']
const colors=['#285344','#24547b','#aa3d2c','#7a3020','#c25529','#9d3524','#184761','#284857','#884629','#415f3e','#bb3d28','#772d22','#42567a','#876747','#8a3d28','#934d37']
const books=['#f9df9a','#98c3bf','#df7855','#418899','#367367','#d09846','#f3ebdb','#325471']
const uv=(x,y,w,h)=>[(x+1.5)/2048,1-(y+h-1.5)/1024,(x+w-1.5)/2048,1-(y+1.5)/1024]
const signUV=i=>uv(i%4*512,Math.floor(i/4)*96,512,96)
const viewUV=i=>uv(i%4*512,384+Math.floor(i/4)*240,512,240)
function atlas(c){
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function label(s,x,y,w,size,ink,family='"PingFang SC","Microsoft YaHei",sans-serif'){
  c.textAlign='center';c.textBaseline='middle'
  c.font='bold '+size+'px '+family;c.fillStyle=ink;c.fillText(s,x,y,w)
 }
 function fade(y,h,a,b){
  let v=c.createLinearGradient(0,y,0,y+h);v.addColorStop(0,a);v.addColorStop(1,b);return v
 }
 names.forEach((s,i)=>{
  c.save();c.translate(i%4*512,Math.floor(i/4)*96)
  r(0,0,512,96,colors[i]);r(0,0,512,96,fade(0,96,'#ffffff16','#08060438'))
  if(i<2){
   r(6,5,500,2,'#e3c285');r(6,89,500,2,'#e3c285')
   for(const d of [-1,1]){
    c.save();c.translate(56+d*13,48);c.rotate(-d*.2)
    r(-10,-16,20,36,'#ffebbd');r(-7,-12,14,1.4,colors[i]);r(-7,-6,14,1.4,colors[i]);c.restore()
   }
   label([...s].join(' '),289,54,354,70,'#171f22','STKaiti,KaiTi,serif')
   label([...s].join(' '),288,51,354,70,'#fff5ca','STKaiti,KaiTi,serif')
  }else{
   r(0,87,512,3,'#e3c28b');r(0,6,512,1,'#fff5d998')
   label([...s].join('  '),256,52,457,62,'#fff9da')
  }
  c.restore()
 })
 for(let j=0;j<8;j++){
  c.save();c.translate(j%4*512,384+Math.floor(j/4)*240)
  r(0,0,512,240,fade(0,240,'#1b2d37','#503d31'))
  for(let i=0;i<5;i++){
   r(i*110,14,48,5,'#fff4bb');r(i*110,19,48,10,fade(19,10,'#ffefa95e','#ffedad00'))
  }
  for(let side of [0,314]){
   if(j===0||j===1||j===3||j===7){
    for(let k=0;k<5;k++){
     const y=70+k*36;r(side,y,198,6,'#aa7246');r(side,y+5,198,5,'#221b18')
     for(let x=3;x<192;){
      let h=19+(x*3+j*5+k*7)%10,w=4+(x*7+j*3+k)%7
      r(side+x,y-h,w,h,books[(x+k)%8]);r(side+x,y-h+5,w,1,'#fbffec99')
      r(side+x+1,y-5,2,3,'#422b235f');x+=w+2
     }
    }
   }else if(j===2||j===4||j===5){
    r(side+10,46,178,45,'#aa4126')
    label(['','', '面 食','','新 鲜','热 食'][j],side+99,71,146,28,'#ffe591')
    for(let i=0;i<3;i++){
     r(side+21+i*59,124,33,13,'#ad7654');r(side+34+i*59,133,6,62,'#634637')
     r(side+9+i*59,156,18,36,'#b98757')
    }
   }else for(let k=0;k<3;k++){
    r(side,109+k*42,196,5,'#a6a8a6')
    for(let i=0;i<10;i++)r(side+2+i*19,79+k*42,16,30,books[(i+j+k)%8])
   }
  }
  r(199,15,114,219,'#10293588')
  r(0,18,512,216,fade(18,216,'#4284a43d','#1d354854'))
  c.fillStyle='#c4f2ff1c';c.beginPath();c.moveTo(0,145);c.lineTo(512,45);c.lineTo(512,97);c.lineTo(0,197);c.fill()
  for(let x of [4,97,197,254,310,411,504]){
   r(x,2,5,235,'#e4dfce');r(x+4,0,3,239,'#444a47')
  }
  r(0,41,512,4,'#c9c4ad');r(0,144,512,6,'#d65036');r(0,229,512,11,'#615a51')
  for(let x of [233,272])r(x,129,3,40,'#f7e7b1')
  c.restore()
 }
 r(0,864,2048,160,'#f8efda')
 r(0,864,512,160,'#286653');label('砀 山 中 学',256,927,441,72,'#fff7e4');label('DANGSHAN ZHONGXUE',256,994,392,24,'#e0eedb')
 r(512,864,512,160,'#196797');label('人 民 东 路',768,928,431,68,'#fff');label('RENMIN DONGLU',768,989,355,27,'#d8effa')
 r(1024,864,512,160,'#725333');label('教 辅   ·   文 具',1280,945,471,59,'#ffedb0')
 r(1536,864,512,160,'#f7eed9')
 label('开学季',1792,917,422,59,'#b93f2c','STKaiti,KaiTi,serif')
 label('笔记本  /  练习册  /  工具书',1792,985,462,32,'#443a31')
}
export function oldStreetMaterials(){
 const map=tex(2048,1024,atlas,false)
 // Offset the asphalt only in depth. At high orbit the road and apron
 // would otherwise quantise to the same depth as the paved base.
 const asphalt=tex(256,256,c=>{
  let seed=1811
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  c.fillStyle='#636568';c.fillRect(0,0,256,256)
  for(let i=0;i<32000;i++){
   c.fillStyle=random()<.5?'#ffffff21':'#0000002a'
   c.fillRect(random()*256,random()*256,random()*1.8,random()*1.8)
  }
 })
 return {oldAsphalt:new T.MeshLambertMaterial({map:asphalt,side:T.DoubleSide,vertexColors:true,polygonOffset:true,polygonOffsetFactor:-.2,polygonOffsetUnits:-1}),
  oldShop:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.22})}
}

const shopAxes=[]
for(let [i,[p,fl,col,front,name]] of g.blocks.entries()){
 if(i>=15||front<0) continue
 const [x,z]=p[(front+1)%p.length],[u,v]=p[front],a=atan2(v-z,u-x)
 const w=hypot(u-x,v-z),n=Math.max(1,Math.round(w/7.8)),span=w/n
 for(let j=0;j<n;j++){
  const id=name&&(i===0?j===n-2:j===Math.floor(n/2))?i===0?0:1:2+(i*5+j*3+(j%3===2?4:0))%14
  shopAxes.push([...move(x,z,a,span*(j+.5)),a,span,id])
 }
}
const blockers=g.lights.map(([x,z])=>[x,z,x,z,.16,8,'pole'])
const [bx,bz,ba]=g.bus
blockers.push([...move(bx,bz,ba,-4.12,-.15),...move(bx,bz,ba,4.12,-.15),.48,3.1,'wall'])
const railings=[]
for(const [x,z,a,w,id] of shopAxes)if(id<2){
 for(const s of [-1,1]){
  let p=move(x,z,a,s*w*.31,1.12)
  blockers.push([...move(...p,a,-.85),...move(...p,a,.85),.32,1.2,'wall'])
 }
}
// Short pedestrian guide rails stop on both sides of each crossing.
function roadAt(p,x){
 for(let i=1;i<p.length;i++)if(x<=p[i][0]){
  const [u,v]=p[i-1],[w,t]=p[i],a=atan2(t-v,w-u)
  return [x,v+(x-u)*(t-v)/(w-u),a]
 }
}
for(let [x0,x1] of [[1222,1270],[1308,1346],[1373,1398],[1454,1507]]){
 const [x,z,a]=roadAt(g.roads[0].p,(x0+x1)/2)
 const [u,v]=move(x,z,a,0,-11.38),d=x1-x0
 railings.push([u,v,a,d])
 blockers.push([...move(u,v,a,-d/2),...move(u,v,a,d/2),.097,1,'wall'])
}
const boards=[[1172,1],[1485,-1],[1560,1]].map(([x,s])=>{
 const [u,v,a]=roadAt(g.roads[0].p,x),q=move(u,v,a,0,s*12.02)
 blockers.push([...q,...q,.13,3.34,'pole'])
 return [...q,a]
})
const racks=[[1177,165,.11,3],[1203,168,.11,3],[1347,188,.11,6],[1376,190,.11,7],[1391,192,.11,5],[1461,197,.11,6],[1473,198,.11,4]]
for(const [x,z,a,n] of racks){
 const r=(n-1)*.48
 blockers.push([...move(x,z,a,-r),...move(x,z,a,r),.69,1.06,'wall'])
}
const snacks=[[1183,163,.11,5],[1202,163.5,.11,4],[1388,190,.11,4]]
for(const [x,z,a]of snacks)blockers.push([...move(x,z,a,-.85),...move(x,z,a,.85),.54,2.41,'wall'])
export const oldLights=g.lights.map(([x,z,a,s])=>[...move(x,z,a,0,-s*2),7.603,21,1.18])
export const oldStreet={
 bounds:[[1060,-345],[1808,-345],[1808,421],[1060,421]],roads:g.roads,
 buildings:g.blocks.filter((_,i)=>!oldSchoolBlocks.includes(i)).map(([p,f,tone,front,name,source,roof])=>[p,+(f*3.08+1.1+(roof?Math.min(2.55,roof[3]*.155):f>=5?1.8:0)).toFixed(2),name||(front>=0?'沿街商铺':f>8?'住宅楼':'街坊楼房')]),
 blockers,trees:g.trees.filter(([,x,z])=>!(x>=1473&&x<=1485&&z< -189)),drive:[1425.46,208,Math.atan2(-32.9,-2.26)]
}
// All local fronts face +Z. The rack, sill and awning have true depth for on-foot views.
function front(x,z,a,w,id){
 const pt=(u,v)=>move(x,z,a,u,v)
 const b=(u,y,v,W,h,d,c,m='detail')=>{const [X,Z]=pt(u,v);box(X,y,Z,W,h,d,c,a,m)}
 const print=(u,y,v,W,H,U)=>wall('oldShop',...pt(u,v),a,W,y,H,white,U)
 const book=id<2,shade=[0x226054,0x2c608d,0xab4436,0x944635,0x963f26,0xa34526][id%6]
 print(0,.08,.065,w-.08,2.94,viewUV(book?id:[3,11].includes(id)?2:[4,5,14,15].includes(id)?5:[8,9,13].includes(id)?4:[2,12].includes(id)?3:6))
 b(0,3.51,.18,w-.04,1.04,.35,metal,'build')
 print(0,3.02,.366,w-.14,.98,signUV(id))
 b(0,.10,.21,w-.06,.2,.5,stone)
 b(-w*.5+.09,1.54,.12,.18,3.08,.29,0xd1c7b4)
 if(book||id%3===1){
  const d=book?1.52:.98
  const corner=(u,y,v)=>{let [X,Z]=pt(u,v);return [X,y,Z]}
  let n=book&&id===0?13:1
  for(let i=0;i<n;i++){
   const l=w*(-.48+.96*i/n),r=l+w*.96/n,c=i%2===0||!book?shade:0xf1e7ca
   quad('detail',corner(l,2.65,d),corner(r,2.65,d),corner(r,2.94,.16),corner(l,2.94,.16),c)
   b((l+r)/2,2.582,d,r-l,.145,.044,c)
  }
 }
 if(!book)return
 for(let s of [-1,1]){
  b(s*.28,1.31,.158,.038,.54,.05,0xe7d4a8)
  b(s*w*.37,4.19,.49,.98,.045,.24,0xffe9b6,'glow')
  b(s*w*.37,4.19,.25,.068,.045,.52,metal)
  const mid=s*w*.31
  b(mid,.51,1.12,2.05,1.02,.61,0x795238)
  for(let k=0;k<3;k++){
   const y=.13+k*.33
   b(mid,y,1.45,2.1,.046,.25,0xd4ac72)
   for(let j=0;j<11;j++){
    let h=.196+(j*3+k*7)%8*.012
    b(mid+(j-5)*.174,y+.021+h*.5,1.47,.155,h,.127,parseInt(books[(j+id*5+k*3)%8].slice(1),16))
   }
  }
  for(let j=0;j<5;j++)for(let k=0;k<2+(j+id)%4;k++)b(mid+(j-2)*.38,1.057+.048*k,1.15,.306,.041,.4,parseInt(books[(j*3+id+k)%8].slice(1),16))
 }
 if(id===0)print(-w*.315,1.46,.108,1.82,.64,uv(1536,864,512,160))
 print(w*.31,1.76,.108,1.85,.6,uv(1024,864,512,160))
}
function busStop(){
 const p=(u,v)=>move(bx,bz,ba,u,v)
 function part(u,y,v,w,h,d,c,m='detail'){const [x,z]=p(u,v);box(x,y,z,w,h,d,c,ba,m)}
 part(0,2.94,0,9.7,.22,2.02,0x2d574c,'build')
 part(0,2.84,.96,9.4,.055,.045,0xe6c787,'glow')
 for(const u of [-4.35,-1.83,1.83,4.35])part(u,1.43,-.45,.133,2.86,.147,0x26443c)
 for(let i=0;i<3;i++)part(0,.5,.09+i*.134,3.48,.094,.106,0xac683c)
 for(let u of [-1.45,1.45])part(u,.255,.27,.13,.51,.36,metal)
 for(const s of [-1,1]){
  let u=s*3.1
  part(u,1.59,-.4,2.31,1.96,.115,0x245244)
  part(u,1.41,-.32,2.11,1.44,.045,0xeee6cf)
  for(let j=0;j<4;j++){
   part(u,1.88-j*.32,-.282,1.91,.017,.024,[0x358072,0xd17a35,0x3b7094,0x815840][j])
   for(let k=-4;k<=4;k++)part(u+k*.21,1.88-j*.32,-.264,.045,.065,.022,k?metal:0xb63f26)
  }
  wall('oldShop',...p(u,-.317),ba,2.11,2.12,.407,white,uv(0,864,512,160))
 }
 part(0,2.48,-.43,3.52,.718,.115,0x255043)
 wall('oldShop',...p(0,-.353),ba,3.4,2.148,.68,white,uv(0,864,512,160))
}
function markRoad(i){
 const {p,w}=g.roads[i]
 const gaps=i===0?[1083,1143,1295,1426,1536,1613,1726]:[1146,1251,1412,1532,1717]
 const zebra=i===0?[1102,1279,1405,1447,1597,1709]:[1163,1396,1513,1550,1700]
 eachLine(p,(x,z,u,v,a,d)=>{
  const line=(t,f,l,w,c)=>{const [m,n]=move(x,z,a,t,f);patch('paint',m,.012,n,l,w,a,c)}
  let step=d/Math.ceil(d/4)
  for(let t=step*.5;t<d;t+=step){
   let x0=x+t*cos(a)
   if(gaps.some(j=>Math.abs(j-x0)<7)||zebra.some(j=>Math.abs(j-x0)<3.6))continue
   for(let sign of [-1,1]){
    line(t,sign*.16,step+.02,.136,0xe8b64e)
    line(t,sign*(w/2-.57),step+.02,.155,0xeae7d9)
    if(t<step||(Math.floor((x0-1060)/4)%2===0))line(t,sign*3.8,step*.72,.14,0xe8e8dc)
   }
  }
 },false)
 for(const x of zebra){
  const [u,v,a]=roadAt(p,x)
  for(let j=.75-w/2;j<w/2-.25;j+=.884){
   let [m,n]=move(u,v,a,0,j);patch('paint',m,.011,n,3.54,.462,a,0xf6f0dc)
  }
  for(let s of [-1,1]){
   let [m,n]=move(u,v,a,-s*3,s*w*.25);patch('paint',m,.011,n,.265,w*.5-.62,a,0xfefbf1)
  }
 }
}
// The adjacent athletics oval is now part of the fifth school.
function northPitch(){
 for(let d of [-1,1]){
  let cx=1297+d*9.2
  patch('solid',cx,.112,-246,16,29,.045,0x53728e)
  const tag=(u,v,w,h)=>{let [X,Z]=move(cx,-246,.045,u,v);patch('paint',X,.147,Z,w,h,.045,white)}
  tag(0,0,15,.1)
  for(let s of [-1,1]){
   tag(7.5*s,0,.11,28);tag(0,14*s,15,.11);tag(0,8.2*s,5,.11)
   for(let k of [-1,1])tag(2.5*k,11.1*s,.1,5.8)
  }
 }
}
export function buildOldStreet(){
 for(const [k,mat,y,col,size] of [
  ['major','oldAsphalt',0,white,4.2],['minor','oldAsphalt',0,0xe3e6e5,4.3],
  ['ramps','paving',.003,0xe0d6c6,5],['side','paving',.127,0xe8e2d6,4.5],
  ['groves','lawn',.049,0xb5c69a,6.1]
 ]){
  for(const rings of g[k]){
   poly(mat,rings,y,col,size)
   if(k==='side')for(const ring of rings)eachLine(ring,(x,z,u,v,a,d)=>{
    box((x+u)/2,.051,(z+v)/2,d+.012,.155,.145,0xb8b4a9,a,'build')
   })
  }
 }
 markRoad(0);markRoad(1);northPitch()
 for(const [i,[p,f,tone,side,title,id,roof]] of g.blocks.entries()){
  if(oldSchoolBlocks.includes(i))continue
  outerBuilding(p,f,f>=9?'tower':'block',id??i+5580,[tone,i<15?-1:side,roof])
 }
 for(const args of shopAxes)front(...args)
 busStop()
 for(const r of racks)cycleRack(...r)
 for(const stall of snacks)snack(...stall)
 for(const [x,z,a] of boards){
  pole(x,.02,z,x,3.05,z,.084,metal,6,.062,'lampPost')
  box(x,2.82,z,2.9,.88,.1,metal,a,'lampPost')
  for(let s of [-1,1])wall('oldShop',...move(x,z,a,0,s*.058),a+(s<0?PI:0),2.84,2.403,.84,white,uv(512,864,512,160))
 }
 for(const [x,z,a,s] of g.lights){
  pole(x,.05,z,x,7.8,z,.137,0x566368,7,.079,'lampPost')
  const [u,v]=move(x,z,a,0,-s*2)
  pole(x,7.1,z,u,7.68,v,.057,metal,5,.048,'lampPost')
  box(u,7.69,v,.39,.146,1.19,metal,a,'lampPost')
  box(u,7.603,v,.33,.043,1.08,0xfff2c9,a,'glow')
 }
 for(const [x,z,a,w] of railings){
  for(let y of [.3,1])box(x,y,z,w,.062,.069,0xd4d4c5,a,'detail')
  let n=Math.ceil(w/3)
  for(let j=0;j<=n*6;j++){
   let [u,v]=move(x,z,a,w*(j/(n*6)-.5))
   if(j%6===0){
    box(u,.55,v,.113,.99,.102,metal,a,'detail')
    box(u,.95,v,.13,.176,.13,0xe5aa3c,a,'detail')
   }else box(u,.65,v,.035,.66,.035,0xe0e0d7,a,'detail')
  }
 }
}
function cycleRack(x,z,a,n){
 const dark=0x34393c
 patch('ao',x,.035,z,n*1.45,2.6,a,white)
 for(let i=0;i<n;i++){
  const [cx,cz]=move(x,z,a,(i-(n-1)/2)*.96)
  const b=a+1.1+.09*(i%4)
  const frame=[0x308092,0xd7c285,0x914842,0x293c4d,0x5c8588][i%5]
  const pos=(t,y,r=0)=>{const [u,v]=move(cx,cz,b,t,r);return[u,y,v]}
  const line=(u,v,r,c=frame)=>pole(...pos(...u),...pos(...v),r,c,4,r,'detail')
  for(let s of [-1,1]){
   for(let j=0;j<14;j++){
    const ring=(theta,r)=>pos(s*.52+cos(theta)*r,.319+.32*sin(theta)*r/.32)
    let t=j*PI/7,t1=(j+1)*PI/7
    quad('detail',ring(t,.32),ring(t1,.32),ring(t1,.271),ring(t,.271),dark)
    if(j%4===0)line([s*.52,.32],[s*.52+cos(t)*.29,.319+sin(t)*.29],.0055,0xa6a9a6)
   }
   line([s*.52,.32],[-.11,.35],.024)
  }
  line([-.52,.32],[-.19,.77],.027)
  line([-.19,.77],[-.11,.35],.026)
  line([-.11,.35],[.32,.71],.025)
  line([-.16,.64],[.32,.71],.024)
  line([.52,.32],[.28,.93],.021,metal)
  line([.28,.93,-.25],[.28,.93,.25],.024,dark)
  box(...pos(-.19,.8),.22,.076,.143,dark,b,'detail')
  box(...pos(.5,.737),.23,.165,.28,metal,b,'detail')
  box(...pos(.5,.825),.245,.026,.294,0x808379,b,'detail')
 }
}
function snack(x,z,a,id){
 function block(t,y,v,w,h,d,c){const [u,q]=move(x,z,a,t,v);box(u,y,q,w,h,d,c,a,'detail')}
 patch('ao',x,.022,z,3.8,2.1,a,white)
 block(0,.565,0,2.03,.83,.98,0x9f6043)
 block(0,1,0,2.2,.083,1.04,0xd8c9ac)
 for(let s of [-1,1]){
  for(let d of [-1,1]){
   block(s*.89,.105,d*.35,.19,.21,.069,metal)
   block(s*.94,1.56,d*.41,.049,1.20,.049,metal)
  }
  const [u,v]=move(x,z,a,.55*s,0)
  for(let i=0;i<3;i++){
   let y=1.04+i*.105
   pole(u,y,v,u,y+.11,v,.323,0xe6b479,10,.323,'detail')
   pole(u,y+.088,v,u,y+.11,v,.328,0xad7041,10,.328,'detail')
  }
  pole(u,1.359,v,u,1.46,v,.331,0xf0c38d,10,.021,'detail')
 }
 for(let j=-5;j<=5;j++)block(j*.215,2.23,0,.218,.195,1.7,j%2?0xab3e24:0xf1e1ba)
 wall('oldShop',...move(x,z,a,0,.51),a,1.91,.3,.605,white,signUV(id))
}
