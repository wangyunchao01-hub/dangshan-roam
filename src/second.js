// Two separate eras. Approximate structures in a shared, metre-based city.
// The small western site is an interpretation of the former school.
import * as T from 'three'
import {move,patch,poly,box,pole,quad,tex,wall,eachLine,PI,cos,sin} from './geom.js'
const rect=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
const bounds=(x,z,w,d)=>rect(x-w/2,z-d/2,x+w/2,z+d/2)
const road=(name,w,...p)=>({name,w,p,kind:'satellite'})
function second(fresh){
 const key=fresh?'secondNew':'secondOld',name=fresh?'新二中':'老二中'
 const [l,t,r,b]=fresh?[-1754,-1459,-1243,-1070]:[-1385,14,-1216,211]
 const gateZ=fresh?-1261:96,gateX=-1440
 const drive=fresh?[-1218,gateZ,PI]:[-1193,gateZ,PI]
 const street={bounds:fresh?rect(-1790,-1520,-1196,-1040):rect(-1395,0,-1190,220),drive,
 roads:fresh?[road('红山路',18,[-1218,-1040],[-1218,-1261],[-1218,-1484]),road('砀郡路',18,[-1772,-1484],[-1218,-1484]),road('中原路',16,[-1772,-1484],[-1772,-1056])]:[road('老二中门前路',15,[-1190,96],[-1207,96])],trees:[],buildings:[],blockers:[]}
 const buildings=[],trees=[],fields=[],blockers=[],spots=[],draw=[],walks=[]
 const boundary=rect(l,t,r,b),brick=fresh?0xa6654d:0x934f3b,ivory=fresh?0xe4dbc4:0xd5c5a1
 const plan={boundary,buildings,trees,fields,blockers,spots}
 const view=(name,x,z,a,d=19,tilt=.223)=>spots.push({name,walk:[x,z,a],view:[x,z,a,d,tilt,2.5]})
 const hedge=(x,z,u,v,gap=10)=>{
  const n=Math.ceil(Math.hypot(u-x,v-z)/gap)
  for(let i=0;i<n;i++)trees.push(['tree',x+(u-x)*(i+.5)/n,z+(v-z)*(i+.5)/n,.33,1])
 }
 const garden=(x,z,w,d)=>{
  const p=bounds(x,z,w,d)
  fields.push([p,'#729366'])
  draw.push(()=>{poly('lawn',[p],.032,0xc2cc95,7);eachLine(p,(x,z,u,v,a,d)=>box((x+u)/2,.045,(z+v)/2,d,.14,.22,ivory,a,'build'))})
  if(w>d)hedge(x-w*.46,z,x+w*.46,z,10)
  else hedge(x,z-d*.46,x,z+d*.46,10)
 }
 function block(x,z,w,d,n,title,style='class'){
  const h=n*3.82+.6
  buildings.push([bounds(x,z,w,d),h,title])
  draw.push(()=>{
   box(x,h/2,z,w,h,d,ivory,0,'build')
   box(x,.42,z,w+.2,.85,d+.2,0x6b6359)
   box(x,h,z,w+1,.38,d+1,0xebe5d4)
   if(!fresh){
    for(const s of [-1,1]){
     const y=h+.28,k=d/2+.7
     quad('build',[x-w/2-.5,y,z+s*k],[x+w/2+.5,y,z+s*k],[x+w/2+.5,y+1.75,z],[x-w/2-.5,y+1.75,z],0x8d4836)
    }
    box(x,h+2,z,w+1,.21,.22,0x673a2e)
   }else box(x,h+.54,z,w*.31,1.4,d*.6,0xbfb6a8)
   for(let i=0;i<4;i++){
    const a=i*PI/2,len=i%2?d:w,off=(i%2?w:d)/2
    const part=(s,y,depth,L,H,D,color,m='solid')=>{
     const [u,v]=move(x,z,a,s,off+depth)
     box(u,y,v,L,H,D,color,a,m)
    }
    const count=Math.max(2,Math.round(len/4.2)),unit=len/count
    for(let k=0;k<count;k++){
     const pos=unit*(k+.5)-len/2
     const column=fresh&&(k===0||k===count-1||style==='hall'&&k%4===0)
     if(column)part(pos,h*.5,.085,unit,h,.22,brick,'build')
     for(let j=0;j<n;j++){
      const door=j===0&&k===Math.floor(count/2),Y=j*3.82+(door?1.48:2.04),H=door?2.96:1.88
      part(pos,Y,.213,unit*.747,H,.12,0x334851)
      part(pos,Y,.285,unit*.706,H-.14,.054,(j+k)%5===0?0x759093:0x536e78,'detail')
      part(pos,Y,.327,.085,H,.079,ivory,'detail')
      part(pos,Y+H*.19,.328,unit*.72,.07,.08,ivory,'detail')
      if(door)part(pos,3.24,.84,unit*1.48,.25,1.86,0x705d50)
     }
    }
    for(let j=1;j<n;j++)part(0,j*3.82,.145,len,.176,.39,ivory)
   }
  })
 }
 function barrier(x,z,u,v){
  blockers.push([x,z,u,v,.2,2,'wall'])
  draw.push(()=>{
   const a=Math.atan2(v-z,u-x),d=Math.hypot(u-x,v-z)
   box((x+u)/2,.32,(z+v)/2,d,.65,.46,brick,a,'build')
   for(const y of [.69,1.81])box((x+u)/2,y,(z+v)/2,d,.115,.19,0x494444,a)
   for(let i=0;i<d;i+=.435){
    const [m,q]=move(x,z,a,i),post=Math.round(i/.435)%11===0
    box(m,1.16,q,post?.5:.048,post?2.34:1.48,post?.49:.057,post?ivory:0x484748,a,post?'build':'detail')
   }
  })
 }
 function gate(x,z,a,isMain){
  const w=fresh?(isMain?42:27):21
  const pt=(u,h,v)=>{const [m,n]=move(x,z,a,u,v);return [m,h,n]}
  for(const side of [-1,1]){
   for(const u of [side*(w/2-1),side*6.35]){
    const [m,,n]=pt(u,0,0);blockers.push([m,n,m,n,.83,6,'wall'])
   }
  }
  draw.push(()=>{
   const high=fresh?(isMain?6.27:4.9):4.46
   const sideEntry=fresh&&!isMain
   for(const s of [-1,1]){
    for(const u of [s*(w/2-1),s*6.35]){
     box(...pt(u,high/2,0),1.63,high,2.3,sideEntry?0xaaa396:brick,a,'build')
     for(let j=.85;j<high-.5;j+=.55)box(...pt(u,j,0),1.65,.025,2.32,0x763f32,a)
     box(...pt(u,high/2,1.18),.12,high-1,.1,0xe1bd8b,a)
     if(Math.abs(u)>8){
      box(...pt(u,high+.69,0),.45,.78,.45,0xffe8c3,a,'glow')
      box(...pt(u,high+1.06,0),.72,.126,.72,0x563d30,a)
     }
     for(const y of [.35,high-.32])box(...pt(u,y,0),1.98,.62,2.6,ivory,a)
    }
   }
   if(sideEntry){
    for(const v of [-1.42,1.42])box(...pt(0,high,v),w,.42,.64,0x493d33,a)
    for(let i=-12;i<=12;i++)box(...pt(i,high+.18,0),.28,.28,4.8,0xb9ae94,a)
   }else if(!fresh){
    box(...pt(0,high,0),w+1,.36,3.36,0x723e31,a)
    for(let j=0;j<7;j++)box(...pt(0,high+.25+j*.14,0),w+1.72-j*.17,.192,4.16-j*.6,0x6f4036,a)
    box(...pt(0,high+1.23,0),w+1,.23,.3,0x59322b,a)
   }else for(let i=-10;i<=10;i++){
    const u=i*w/20,y=high+(fresh?.8:0)*(1-i*i/100)
    box(...pt(u,y,.1),w/20+.09,.51,5.2,0x50372e,a)
    box(...pt(u,y+.29,.1),w/20+.128,.125,5.35,ivory,a)
   }
   const signWidth=isMain?21:sideEntry?15:13.4
   box(...pt(0,high-.22,2.66),signWidth,1.995,.29,0x59372e,a)
   box(...pt(0,high-.22,1.84),signWidth,1.94,1.6,fresh?0x57382f:ivory,a)
   for(const h of [-1.21,.78])box(...pt(0,high+h,2.78),signWidth+.4,.081,.29,0xd3b991,a)
   for(const s of [-1,1])for(const h of [.46,1.3,2.14])box(...pt(s*9,h,0),4.4,.06,.14,0x514f4c,a)
   const [sx,,sz]=pt(0,0,2.824)
   wall('secondSign',sx,sz,a,signWidth,high-1.194,1.95,0xffffff)
   for(let s=-1;s<=1;s+=2)box(...pt(s*4.8,1,0),.42,2,.43,0x6e7779,a)
  })
 }
 barrier(l,t,l,b);barrier(l,b,r,b);barrier(r,t,r,gateZ-8);barrier(r,gateZ+8,r,b)
 gate(r,gateZ,-PI/2,false)
 for(const k of [-1,1])blockers.push([r,gateZ+k*6,r,gateZ+k*11,.2,2,'wall'])
 if(fresh){
  barrier(l,t,gateX-21,t);barrier(gateX+21,t,r,t);gate(gateX,t,PI,true)
  blockers.push([-1496,-1318,-1484,-1318,3,.6,'wall'])
  for(const k of [-1,1])blockers.push([gateX+k*6,t,gateX+k*11,t,.2,2,'wall'])
  block(-1410,-1451,13,8,1,'北门传达室')
  view('砀郡路北门',gateX,t-18,PI/2,29,.137)
  view('红山路东门',r+15,gateZ,PI)
  view('教学组团',-1439,-1192,PI,43,.4)
  view('运动场看台',-1601,-1277,PI,54,.42)
  view('中心广场',-1440,-1332,-PI/2,50,.44)
  view('篮球场',-1320,-1261,PI/2)
  for(const x of [-1494,-1386])for(const z of [-1204,-1125]){
   for(const s of [-1,1])block(x,z+s*23,82,14,5,'教学楼')
   block(x-37,z,8,32,3,'连廊')
   block(x+37,z-11,8,10,3,'连廊');block(x+37,z+11,8,10,3,'连廊')
   garden(x,z,47,17)
  }
  for(const x of [-1517,-1364]){
   block(x,-1384,89,26,5,'综合楼','hall')
   block(x,-1427,78,17,5,'实验楼')
   garden(x,-1354,78,15)
  }
  for(const x of [-1700,-1606])for(const z of [-1419,-1122])block(x,z,76,21,6,'宿舍')
  for(const z of [-1406,-1354,-1144,-1102])block(-1295,z,69,24,4,'生活楼')
  block(-1590,-1280,12,91,2,'看台')
  garden(-1572,-1278,11,224);garden(-1440,-1290,183,22)
  garden(-1456,-1428,15,37);garden(-1424,-1428,15,37)
  garden(-1257,-1164,7,147);garden(-1257,-1364,7,137)
  garden(-1440,-1083,204,8)
  for(const x of [-1494,-1386]){
   garden(x,-1165,63,8)
   garden(x,-1245,63,9)
   garden(x,-1315,72,11)
  }
  for(const z of [-1445,-1090])garden(-1650,z,164,9)
  for(const z of [-1388,-1157])garden(-1667,z,119,13)
  garden(-1732,-1276,14,190)
  garden(-1759,-1276,6,318)
  garden(-1610,-1281,10,153)
  garden(-1350,-1297,6,54);garden(-1350,-1228,6,47)
  garden(-1293,-1328,77,9)
  garden(-1290,-1440,71,11)
  garden(-1236,-1350,6,126)
  garden(-1236,-1164,6,129)
  garden(-1556,-1176,9,145)
  garden(-1556,-1373,9,142)
  garden(-1512,-1470,76,6)
  garden(-1368,-1470,76,6)
  garden(-1440,-1345,12,42)
  walks.push([[-1440,-1462],[-1440,-1095]],[[-1252,-1261],[-1561,-1261]],[[-1547,-1372],[-1547,-1101]])
 }else{
  barrier(l,t,r,t);block(-1228,78,12,9,1,'门房')
  view('西关老校门',r+15,gateZ,PI,18,.15)
  view('老教学楼',-1310,89,-PI/2)
  view('校园东路',-1237,111,PI/2)
  view('老操场',-1365,169,0,36,.38)
  view('林荫道',-1344,96,0)
  block(-1320,34,99,17,4,'老教学楼')
  block(-1326,68,83,15,4,'教学楼')
  block(-1251,44,35,23,3,'实验楼')
  block(-1342,117,61,14,3,'综合楼')
  block(-1366,95,14,18,2,'办公楼')
  garden(-1376,56,5,66);garden(-1261,69,9,18)
  garden(-1328,131,66,4);garden(-1241,169,5,50)
  garden(-1321,52,82,6);garden(-1307,83,94,5);garden(-1291,105,112,4)
  garden(-1224,166,7,71);garden(-1379,162,6,76)
  walks.push([[-1211,96],[-1355,96]],[[-1303,111],[-1303,196]],[[-1240,68],[-1240,131]])
 }
 const cx=fresh?-1670:-1302,cz=fresh?-1276:170,A=fresh?49:29,B=fresh?48:36,a=fresh?PI/2:0
 const oval=j=>Array.from({length:98},(_,i)=>{
  const q=i%49*PI/48-PI/2+(i>48?PI:0)
  return move(cx,cz,a,(i>48?-B:B)+(A-j)*cos(q),(A-j)*sin(q))
 })
 fields.push([oval(0),'#a95e47'],[oval(9),'#417a60'])
 function court(x,z){
  const p=bounds(x,z,17,31)
  fields.push([p,'#508990'])
  draw.push(()=>{
   poly('paint',[p],.018,0x487c80)
   for(const s of [-1,1]){
    patch('paint',x+7.5*s,.031,z,.13,28,0,0xffffff)
    patch('paint',x,.031,z+s*14,15,.13,0,0xffffff)
    patch('paint',x,.029,z+s*11.45,4.5,5,0,0xb86950)
    box(x,1.67,z+s*14,.19,3.4,.21,0x346268)
    box(x,3.39,z+s*13.21,1.84,1.1,.12,0xcddace)
    box(x,3.04,z+s*12.84,.49,.114,.58,0xd26030)
   }
   patch('paint',x,.035,z,15,.12,0,0xffffff)
  })
 }
 if(fresh)for(const x of [-1323,-1300,-1277])for(const z of [-1296,-1225,-1188])court(x,z)
 else for(const x of [-1285,-1264])court(x,124)
 function build(){
  for(const rd of street.roads)eachLine(rd.p,(x,z,u,v,a,len)=>{
   const m=(x+u)/2,n=(z+v)/2
   patch('road',m,.003,n,len+.07,rd.w,a,0xe2e2df,[0,0,len/5,rd.w/5])
   patch('paint',m,.016,n,len,.17,a,0xf9bc4a)
   for(const s of [-1,1]){
    const [tx,tz]=move(m,n,a,0,s*(rd.w/2-.28))
    patch('paint',tx,.014,tz,len,.135,a,0xf6f3dc)
   }
  },false)
  poly('paint',[oval(0),oval(9)],.022,0xb2624c)
  for(let i=1;i<9;i++)poly('paint',[oval(i),oval(i+.091)],.031,0xf8ecdb)
  poly('lawn',[oval(9)],.029,0xb6dcad,7)
  for(const k of [-1,1]){
   const [x,z]=move(cx,cz,a,k*(fresh?51:42),0)
   const post=(u,h,v)=>{const [m,n]=move(x,z,a,k*u,v);return [m,h,n]}
   for(const s of [-1,1]){
    pole(...post(0,0,s*3.66),...post(0,2.44,s*3.66),.066,0xeeeeee)
    pole(...post(0,2.44,s*3.66),...post(1.7,0,s*3.66),.052,0xd1d8d2)
   }
   pole(...post(0,2.44,-3.66),...post(0,2.44,3.66),.069,0xffffff)
   for(let j=-12;j<=12;j++)pole(...post(0,2.44,j*.3),...post(1.7,0,j*.3),.013,0xc2cabb,4)
  }
  const circle=(r)=>Array.from({length:48},(_,i)=>move(cx,cz,i*PI/24,r))
  poly('paint',[circle(7.3),circle(7.1)],.063,0xf4eee3)
  const tx=fresh?-1407:-1296,tz=fresh?-1261:96
  patch('paving',tx,.004,tz,fresh?326:144,9,0,0xc5bcb3,[0,0,64,2])
  if(fresh){
   for(const x of [-1546,-1440,-1339]){
    patch('paving',x,.008,-1176,8,172,0,0xc5bdb5,[0,0,2,30])
   }
   for(let j=-5;j<=5;j++)patch('paint',-1218,.029,-1261+j*.85,16,.43,0,0xfffcf2)
   for(let j=-5;j<=5;j++)patch('paint',-1440+j*.85,.029,-1484,.43,16,0,0xfffcf2)
  }
  const W=fresh?102:84,D=fresh?63:34
  for(const s of [-1,1])for(const [u,v,w,d] of [[s*W/2,0,.16,D],[0,s*D/2,W,.16],[0,0,.16,D]]){
   const [x,z]=move(cx,cz,a,u,v);patch('paint',x,.055,z,w,d,a,0xf8f6dc)
  }
  for(const f of draw)f()
  if(fresh){
   for(const k of [-1,1]){
    for(let j=0;j<16;j++)patch('paving',gateX+k*7,.013,t+9+j*5,1.28,4.86,0,0x947667)
    for(let i=0;i<5;i++){
     const x=gateX+27*k,z=t+19+i*12
     box(x,.45,z,.57,.13,3.4,0x9f5734)
     for(const f of [-1,1])box(x,.2,z+f*1.29,.5,.52,.16,0x524e45)
    }
   }
   for(let i=0;i<3;i++)box(-1490,.13+i*.2,-1318,12-i*.5,.23,6-i*.5,ivory)
   for(const f of [-1,0,1])pole(-1490+f*3,0,-1318,-1490+f*3,f?12:15,-1318,.094,0x9b9993,10,.059)
  }
 }
 function materials(){
  const map=tex(2048,256,g=>{
   g.fillStyle=fresh?'#56382d':'#dfceb0';g.fillRect(0,0,2048,256);g.textAlign='center'
   g.font='bold 160px "STKaiti","Songti SC",serif';g.fillStyle=fresh?'#f8cd83':'#9a3223';g.shadowColor='#2818117a';g.shadowBlur=4;g.shadowOffsetY=5
   g.fillText(fresh?'安 徽 砀 山 第 二 中 学':'砀 山 第 二 中 学',1024,186,1930)
  },false)
  return {secondSign:new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})}
 }
 const center=[(l+r)/2,(t+b)/2]
 return {key,name,second:true,plan,street,gate:'东门',walks,title:'砀山第二中学 · '+(fresh?'新校区':'老校区'),address:fresh?'红山路 917 号':'西关旧址（推绘）',center,scale:2.69,overview:[...center,-1.58,fresh?550:263,.98,4],materials,build}
}
export const secondSchools=[second(true),second(false)]
