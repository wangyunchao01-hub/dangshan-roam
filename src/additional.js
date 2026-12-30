// Metric control points in 学校校绘.md. Layouts use the city datum, X east and Z south.
// All architecture here is captured by blender/extract-city.mjs before publication.
import {outerBuilding} from './outerbuild.js'
import * as T from 'three'
import {move,box,patch,wall,pole,poly,eachLine,quad,tex,PI,sin,cos,hypot} from './geom.js'
import blocks from './oldStreet.json' with {type:'json'}
export const oldSchoolBlocks=[39,42,48,62,70]
const ring=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
const rect=(x,z,w,d,a=0)=>ring(-w/2,-d/2,w/2,d/2).map(([u,v])=>move(x,z,a,u,v))
const road=(name,w,...p)=>({name,w,p,kind:'satellite'})
const white=0xf8f6ed,light=0xe8dfcc,metal=0x404c50,shade=0x35434b,gold=0xf5c780
const plots=[
 {key:'first',name:'一小',title:'砀城第一小学 · 梨花校区',address:'梨花一路 · 旭日路东侧',gate:'东大门',plate:'砀城第一小学',
  bounds:ring(1824,-1150,2350,-886),yard:[1941,-1048,2217,-923],entry:2132,roof:0x44756d,accent:0xa56243,
  roads:[road('梨花一路',21.6,[1824,-1122],[1915,-1111],[2317,-1068]),road('旭日路',18,[1915,-1111],[1900,-898]),road('一小门前路',14,[1900,-898],[2132,-898],[2312,-898])]},
 {key:'fourth',name:'四中',title:'砀山县第四中学 · 高中部',address:'宴嬉路西侧 · 桐木路附近',gate:'校门',plate:'砀山县第四中学',
  bounds:ring(1970,-1924,2688,-1470),yard:[2216,-1875,2468,-1574],entry:2397,roof:0x475a6f,accent:0x974839,
  roads:[road('桐木路',22,[1970,-1607],[2181,-1556],[2397,-1547],[2641,-1528]),road('宴嬉路',22,[2641,-1491],[2641,-1528],[2670,-1903])]},
 {key:'fifth',name:'五中',title:'砀山县第五中学 · 东关老校址推绘',address:'砀师路一带 · 校址待核',gate:'老校门',plate:'砀山县第五中学',
  bounds:ring(1419,-445,1571,-174),yard:[1420,-433,1567,-207],entry:1479,roof:0x67453e,accent:0x89614c,
  roads:[road('五中门前接道',9,[1479,-181.85833333333332],[1479,-202])]}
]
function materials(site){
 const name=tex(1536,176,g=>{
  g.fillStyle=site.plaque|| (site.key==='first'?'#335e59':site.key==='fourth'?'#652d24':'#ede0c7')
  g.fillRect(0,0,1536,176)
  const ink=site.key==='fifth'?'#9e3527':'#ffe1a1'
  g.textBaseline='middle';g.textAlign='center';g.font='bold 127px "Kaiti SC","STKaiti","KaiTi","Songti SC",serif'
  const n=site.plate.length
  ;[...site.plate].forEach((c,i)=>{
   const x=768+(i-(n-1)*.5)*Math.min(183,1410/n)
   g.fillStyle='#21140c78';g.fillText(c,x+4,94);g.fillStyle=ink;g.fillText(c,x,89)
  })
  g.fillStyle=ink;for(const y of [6,168])g.fillRect(10,y,1516,2)
 },false)
 const windows=tex(1024,256,g=>{
  for(let j=0;j<4;j++){
   const x=j*256,s=g.createLinearGradient(x,0,x+114,256)
   s.addColorStop(0,'#334452');s.addColorStop(.42,['#91a9ae','#829b9e','#536e78','#97a6a7'][j]);s.addColorStop(1,'#33434b')
   g.fillStyle=s;g.fillRect(x,0,256,256)
   if(j!==2)for(let i=0;i<(j?6:14);i++){
    g.fillStyle=i%2?'#d1c7a66b':'#eae9d88a';g.fillRect(x+8+i*7,13,7,222)
   }
   g.fillStyle='#2b373d';g.fillRect(x,0,256,12);g.fillRect(x,239,256,17)
   for(let i=0;i<4;i++){
    g.fillStyle='#cfd2c6';g.fillRect(x+i*83,9,6,235);g.fillStyle='#273a3e';g.fillRect(x+i*83+6,9,3,231)
   }
   g.fillStyle='#dde0d9';g.fillRect(x,71,256,6)
  }
 })
 const mat=(map,emissiveIntensity)=>new T.MeshStandardMaterial({map,emissiveMap:map,emissive:0xffffff,emissiveIntensity,roughness:.39,vertexColors:true,side:T.DoubleSide})
 return {campusPlate:mat(name,.23),campusWindows:mat(windows,.105)}
}
export function make(cfg){
 const {entry:X,yard:[l,t,r,b],key,roof,accent,roads}=cfg
 const one=key==='first',four=key==='fourth',five=key==='fifth'
 const drive=cfg.drive||[X,one?-898:four?-1547:-181.85833333333332,-PI/2],plots=[],trees=[],fields=[],blockers=[],spots=[],draw=[]
 const plan={boundary:ring(l,t,r,b),buildings:plots,trees,fields,blockers,spots}
 const street={bounds:cfg.bounds,roads,drive,trees:[],buildings:[],blockers:[]}
 const add=(name,x,z,a,d=32,tilt=.21,h=4)=>spots.push({name,walk:[x,z,a],view:[x,z,a,d,tilt,h]})
 const row=(x,z,u,v,n)=>{
  for(let i=0;i<n;i++)trees.push(['tree',x+(u-x)*(i+.5)/n,z+(v-z)*(i+.5)/n,.19*i,1])
 }
 const bed=(x,z,w,d,plant=true)=>{
  const p=rect(x,z,w,d)
  fields.push([p,'#729366'])
  if(plant)row(x-.435*w,z,x+.435*w,z,Math.max(1,Math.floor(w/8)))
  draw.push(()=>{poly('lawn',[p],.057,0xbab893,5);eachLine(p,(x,z,u,v,a,d)=>box((x+u)/2,.106,(z+v)/2,d,.17,.2,0xc5bdac,a,'build'))})
 }
 const level=cfg.level|| (one?3.62:four?3.91:3.52)
 function hall(label,x,z,w,d,f,a=0,pitched=false,original=null){
  const H=level*f+.54
  plots.push([original||rect(x,z,w,d,a),H,label])
  draw.push(()=>{
   const block=(u,v,h,width,depth,height,c,m='build')=>box(...xyz(u,v,h),width,height,depth,c,a,m)
   const xyz=(u,v,h)=>{const [A,B]=move(x,z,a,u,v);return [A,h,B]}
   block(0,0,H/2,w,d,H,five?0xd9c8ab:one?0xf1e9d6:0xe1d7c3)
   block(0,0,.322,w+.24,d+.24,.62,0x918679)
   block(0,0,H-.43,w+.39,d+.36,.53,accent)
   block(0,0,H-.082,w+.83,d+.75,.196,light)
   if(pitched){
    for(const s of [-1,1])quad('build',xyz(-w/2-.41,s*(d/2+.46),H),xyz(w/2+.41,s*(d/2+.46),H),xyz(w/2+.41,0,H+1.69),xyz(-w/2-.41,0,H+1.69),roof)
    block(0,0,H+1.69,w+.94,.18,.17,roof)
    for(const s of [-1,1])quad('build',xyz(w*s/2,-d/2,H),xyz(w*s/2,d/2,H),xyz(w*s/2,0,H+1.69),xyz(w*s/2,0,H+1.69),light)
   }else{
    block(0,0,H+.05,w-.39,d-.38,.115,0x969795)
    for(const s of [-1,1]){
     block(0,s*(d/2-.11),H+.15,w,.223,.356,light)
     block(s*(w/2-.11),0,H+.15,.223,d,.356,light)
    }
    if(w>21){block(w*.227,0,H+1.06,5.4,4.3,2.1,light);block(w*.227,0,H+2.18,5.8,4.58,.18,roof)}
   }
   const bays=Math.max(2,Math.round(w/4.08)),width=w/bays
   for(const s of [-1,1]){
    const edge=s*(d*.5+.038)
    for(let k=0;k<f;k++){
     const y=k*level
     block(0,edge,y+.437,w+.06,.146,.174,accent)
     for(let j=0;j<bays;j++){
      const u=(j+.5)*width-w/2,door=!k&&j===Math.floor(bays*.5)
      const q=(j*3+k+f)%4,h=door?level*.807:level*.585
      const v=y+(door?.16:.967),L=width*.777
      const [A,B]=move(x,z,a,u,edge)
      wall('campusWindows',A,B,a+(s<0?PI:0),L,v,h,white,[q/4+.002,0,(q+1)/4-.002,1])
      block(u,edge+s*.076,v+h+.098,L+.285,.43,.156,light,'detail')
      if(!door)block(u,edge+s*.05,v-.063,L+.173,.262,.125,0xada591,'detail')
      else block(u,edge+s*.879,v+h+.239,L+1.69,1.91,.165,roof)
     }
    }
    for(let j=0;j<=bays;j+=2)block(j*width-w/2,edge,H*.489,.365,.389,H*.969,j%4===0?accent:light)
    block(s*(w*.5+.018),0,H*.51,.232,d*.443,H*.976,accent)
    for(let k=0;k<f;k++){
     const [A,B]=move(x,z,a,s*(w*.5+.16),0)
     wall('campusWindows',A,B,a-s*PI/2,d*.293,.99+k*level,level*.636,white,[.251,0,.746,1])
    }
   }
  })
 }
 function gate(){
  const y=cfg.blue?5.2:one?4.5:four?5.69:4.29
  plots.push([rect(X-14.1,b-2.96,7.31,5.62),4.1,'值班室'])
  draw.push(()=>{
   for(const s of [-1,1]){
    for(const dx of [6.4,9.7]){
     box(X+s*dx,y/2,b,1.03,y,1.28,accent)
     box(X+s*dx,.493,b,1.31,.98,1.55,0x857567)
     box(X+s*dx,y-.35,b,1.21,.24,1.52,light)
     box(X+s*dx,y*.535,b+.651,.58,y*.58,.068,light)
    }
    for(let j=0;j<7;j++){
     const xx=X+s*(5.8-j*.305)
     pole(xx,.11,b,xx,1.186,b,.034,metal,6,.034,'detail')
     pole(xx,.14,b,xx+s*.29,1.16,b,.022,metal,6,.022,'detail')
    }
   }
   box(X,y+.54,b,21.35,1.47,1.668,one||cfg.blue?roof:four?accent:light)
   box(X,y+1.34,b,22.05,.263,2.163,roof)
   if(cfg.blue){
    for(let j=-14;j<=14;j++)box(X+j,y+1.56,b-.88,.14,.25,4.4,0xd1ddd8)
    for(const s of [-1,1])box(X+s*12.5,y+1.24,b-.88,4.8,.36,4.34,roof)
   }
   if(key==='gucheng'){
    for(let j=0;j<3;j++)box(X,y+1.52+.12*j,b,22.8-j*.96,.14,2.72-.58*j,roof)
   }
   if(four)for(let i=-11;i<=11;i++)box(X+i,y+1.562,b,.239,.232,2.673,light)
   if(one)for(const s of [-1,1])for(let j=0;j<3;j++)box(X+s*(8.13+j*.663),y+1.67,b,.592,.59,1.46,[0xd19343,0x6d9880,0xcc704c][j])
   if(five){
    for(const s of [-1,1])quad('build',[X-11.41,y+1.46,b+s*1.337],[X+11.41,y+1.46,b+s*1.337],[X+11.41,y+2.18,b],[X-11.41,y+2.18,b],roof)
   }
   wall('campusPlate',X,b+.853,0,13.68,y-.057,1.254,white)
   for(const s of [-1,1])box(X,y+.557+s*.662,b+.874,20.92,.051,.065,gold)
   box(X-14.1,1.92,b-2.96,7.31,3.84,5.62,light)
   wall('campusWindows',X-14.1,b-.131,0,6.61,1.09,2.29,white,[0,0,.5,1])
   box(X-14.1,3.92,b-2.96,7.85,.287,6.15,roof)
   for(let j=-5;j<=5;j++)patch('paving',X+j*1.21,.141,b+4.46,1.19,8.52,0,j%2?0xccc2b0:0xdecfbd)
  })
  const west=cfg.westDoor?[[l,b,l,cfg.westDoor+7],[l,cfg.westDoor-7,l,t]]:[[l,b,l,t]]
  for(const [x,z,u,v] of [...west,[l,t,r,t],[r,t,r,b],[l,b,X-10,b],[X+10,b,r,b]]){
   blockers.push([x,z,u,v,.19,1.96,'wall'])
   draw.push(()=>{
    const a=Math.atan2(v-z,u-x),d=hypot(v-z,u-x),n=Math.ceil(d/5.86)
    box((x+u)/2,.27,(z+v)/2,d,.56,.36,0xb2a18e,a)
    for(const h of [.68,1.7])box((x+u)/2,h,(z+v)/2,d,.078,.09,metal,a)
    for(let i=0;i<n;i++){
     const [p,q]=move(x,z,a,i*d/n)
     box(p,1,q,.47,2,.47,accent,a)
     box(p,2.031,q,.557,.144,.557,light,a)
     for(let j=1;j<14;j++){
      const [x0,z0]=move(p,q,a,j*d/n/14)
      box(x0,1.17,z0,.043,1.297,.043,metal,a,'detail')
     }
    }
   })
  }
  for(const s of [-1,1])for(const q of [6.4,9.7])blockers.push([X+s*q,b,X+s*q,b,.62,y,'wall'])
 }
 function track(x,z,R,L,a){
  const oval=(r)=>Array.from({length:98},(_,i)=>{
   const j=i%49,t=j*PI/48+(i>=49?PI:0)
   return move(x,z,a,r*cos(t),r*sin(t)+(i>=49?-L:L))
  })
  const outer=oval(R),infield=oval(R-7)
  if(cfg.layout)for(const s of [-1,1])for(const u of [-3.52,3.52]){
   const v=s*(L+(R-10)*.58)
   blockers.push([...move(x,z,a,u,v),...move(x,z,a,u,v+s*1.36),.078,2.39,'pole'])
  }
  fields.push([outer,cfg.blue?'#5288af':'#b76a54'],[infield,'#417a60'])
  draw.push(()=>{
   poly('solid',[outer],.11,cfg.blue?0x427eae:0xb55b48)
   poly('solid',[infield],.148,0x507e52)
   for(let j=0;j<=6;j++)eachLine(oval(R-j*1.125),(x,z,u,v,ang,d)=>patch('paint',(x+u)/2,.156,(z+v)/2,d+.025,.086,ang,white))
   const mark=(u,v,w,d,c=white,h=.185,q=0)=>{const [X,Z]=move(x,z,a,u,v);patch('paint',X,h,Z,w,d,a+q,c)}
   const w=R-10,len=L+(R-10)*.58
   for(let k=0;k<12;k++)mark(0,len*((k+.5)/6-1),w*2,len/6,k%2?0x517f4a:0x467343,.168)
   for(const s of [-1,1]){
    mark(w*s,0,.138,len*2)
    mark(0,len*s,w*2,.138)
    mark(0,(len-8)*s,w,.126)
    for(const e of [-1,1])mark(e*w/2,(len-4)*s,.126,8)
    const ends=[-1,1].map(q=>move(x,z,a,q*3.52,s*len))
    for(const [X,Z] of ends)pole(X,.184,Z,X,2.39,Z,.065,white,7)
    pole(ends[0][0],2.39,ends[0][1],ends[1][0],2.39,ends[1][1],.066,white,7)
    if(cfg.layout){
     const cord=(u,v,y)=>{const [x1,z1]=move(x,z,a,u,s*(len+v));return [x1,y,z1]}
     for(let j=-16;j<=16;j++){
      const u=j*.22,r=Math.abs(j)===16?.043:.009
      pole(...cord(u,0,2.39),...cord(u,1.36,.18),r,white,4,r,'detail')
     }
     for(let k=1;k<=10;k++){
      const h=2.39-k*.221
      pole(...cord(-3.52,k*.136,h),...cord(3.52,k*.136,h),.011,white,4,.011,'detail')
     }
     for(let j=0;j<6;j++){
      mark(R-.57-1.125*j,L-.48*j,1.08,.107)
      mark(.57-R+1.125*j,.48*j-L,1.08,.107)
     }
    }
   }
   mark(0,0,2*w,.123)
   for(let j=0;j<48;j++){const q=j*PI/24;mark(5.6*cos(q),5.6*sin(q),.76,.091,white,.19,q+PI/2)}
  })
 }
 function court(x,z){
  if(cfg.layout)for(const s of [-1,1])blockers.push([x,z+13.43*s,x,z+13.43*s,.126,3.88,'pole'])
  fields.push([rect(x,z,15,28),'#548398'])
  draw.push(()=>{
   patch('solid',x,.109,z,15,28,0,0x458699)
   for(const s of [-1,1]){
    patch('paint',x+7.15*s,.147,z,.099,27,0,white)
    patch('paint',x,.147,z+13.5*s,14.3,.11,0,white)
    patch('solid',x,.132,z+10.7*s,5,5.6,0,0x9e5843)
    box(x,1.96,z+13.43*s,.18,3.86,.18,0x2e6258)
    box(x,3.548,z+12.61*s,1.84,1.1,.09,light)
    if(cfg.layout){
     box(x,3.36,z+13.01*s,.12,.12,.88,metal)
     for(const f of [-1,1]){
      box(x+.306*f,3.33,z+12.542*s,.039,.49,.041,0xc16445)
      box(x,3.33+f*.243,z+12.542*s,.648,.037,.041,0xc16445)
     }
     for(let k=0;k<36;k++){
      const a=PI*k/36
      patch('paint',x+6.47*cos(a),.157,z+s*(12.15-6.47*sin(a)),.578,.094,PI/2-s*a,white)
      patch('paint',x+1.78*cos(a),.157,z+s*1.78*sin(a),.165,.092,PI/2+s*a,white)
     }
    }
    for(let k=0;k<14;k++){
     const q=k*PI/7
     box(x+.218*cos(q),3.084,z+12.31*s+.218*sin(q),.107,.044,.038,0xe47639,q+PI/2,'detail')
    }
   }
   patch('paint',x,.151,z,14.31,.113,0,white)
  })
 }
 if(!cfg.inTown){
  gate()
  add(cfg.westDoor?'南侧通道':cfg.gate,X,b+10,-PI/2,one?23:four?29:21,.137,3.86)
 }
 if(cfg.layout)cfg.layout({hall,track,court,bed,row,add,plan,draw})
 else if(one){
  for(let i=0;i<3;i++){
   hall('西教学楼 '+(i+1),2056-i*3,-1018+i*31,64,12,4,.088)
   hall('东教学楼 '+(i+1),2121-i*3,-1011+i*30,42,12,4,.088)
  }
  hall('综合楼',2056,-932,91,10,4,.019)
  hall('活动馆',1999,-1022,24,36,2,.061)
  hall('艺体楼',1978,-943,51,13,3,.066)
  for(let j=0;j<3;j++)court(1964+16*j,-978)
  track(2179,-981,29,24,.094)
  for(let j=0;j<3;j++)bed(2050-j*3,-1003+31*j,47,4)
  bed(2124,-997,29,4);bed(2120,-967,31,4)
  row(1948,-1026,1948,-948,9);row(2211,-1030,2211,-939,11)
  add('教学楼间',2089,-988,-PI/2,33,.39,5.6)
  add('东侧跑道',2179,-973,-1.47,86,.65,1.6)
  add('西侧球场',1980,-977,-1.51,39,.42,2)
 }else if(four){
  for(let i=0;i<4;i++){
   hall((i+1)+'号教学楼',2330-i*9,-1850+i*34,86,14,5,.205)
   bed(2327-i*9,-1833+i*34,55,4.6)
  }
  hall('综合楼',2271,-1619,79,17,5,.148)
  hall('实验楼',2315,-1655,64,13,5,.188)
  hall('体育馆',2421,-1793,70,24,2,.177)
  hall('生活楼',2252,-1684,48,13,4,.21)
  hall('东侧教学楼',2351,-1610,56,13,4,.108)
  track(2406,-1700,35,42,.221)
  for(let i=0;i<3;i++)court(2355,-1748+i*29)
  for(let i=0;i<4;i++)bed(2245,-1810+i*32,28,7)
  row(2222,-1855,2222,-1594,26);row(2461,-1853,2461,-1597,25)
  add('教学楼群',2302,-1721,-1.37,67,.46,5)
  add('田径场',2406,-1700,-1.32,109,.615,1.6)
  add('体育馆',2421,-1767,-1.39,38,.18,4)
 }else{
  // Three existing street footprints are reclassified as school buildings.
  // Retain the two cropped north blocks, on the far side of the field.
  for(const i of [48,62,70]){
   const [p,f]=blocks.blocks[i],[[x,z],[u,v],,[m,n]]=p
   const a=Math.atan2(v-z,u-x)
   hall(i===48?'综合楼':'教学楼',p.reduce((s,q)=>s+q[0],0)/4,p.reduce((s,q)=>s+q[1],0)/4,hypot(u-x,v-z),hypot(m-x,n-z),f,a,true,p)
  }
  hall('北教学楼',1508,-408,83,14,5,.056,true)
  hall('北院西楼',1495,-368,13,51,4,.06)
  hall('北院东楼',1550,-364,13,48,4,.06)
  hall('北院连楼',1521,-344,37,9,3,.057)
  hall('风雨教室',1449,-367,42,24,2,.045)
  track(1520,-260,28,35,.065)
  bed(1447,-287,35,5);bed(1444,-245,29,3)
  row(1559,-326,1559,-215,12)
  add('老教学楼',1478,-227,PI,29,.26,4)
  add('东操场',1520,-260,-1.5,76,.694,1.5)
  add('北院',1522,-379,-1.519,34,.295,5)
 }
 // Neighbouring massing follows the rows visible around the school.
 // Keep these outside the campus footprint and in the street collision set.
 const town=(x,z,w,d,f,a=0,front=-1)=>{
  const p=rect(x,z,w,d,a),i=street.buildings.length
  street.buildings.push([p,3.08*f+1.1,'周边街区'])
  draw.push(()=>outerBuilding(p,f,f>=9?'tower':'base',29011+i,[i%3?'grey':'light',front]))
 }
 function avenue(x,z,u,v,n){
  row(x,z,u,v,n)
  for(let i=1;i<n;i+=4){
   const X=x+(u-x)*i/n,Z=z+(v-z)*i/n
   blockers.push([X,Z,X,Z,.155,5,'pole'])
   draw.push(()=>{
    pole(X,.076,Z,X,5.22,Z,.108,metal,8,.057,'lampPost')
    box(X,.258,Z,.31,.37,.31,shade,0,'lampPost')
    box(X,5.17,Z,.28,.083,1.31,metal,0,'lampPost')
    box(X,5.089,Z+.4,.26,.064,.47,0xffdea3,0,'glow')
   })
  }
 }
 function verge(x,z,w,d,a=0){
  const p=rect(x,z,w,d,a)
  draw.push(()=>{
   poly('lawn',[p],.046,0xafbe92,4)
   eachLine(p,(x,z,u,v,a,d)=>box((x+u)/2,.068,(z+v)/2,d,.139,.243,0xc1bdb2,a,'build'))
  })
 }
 function arcade(x,z,w,a){
  draw.push(()=>{
   for(const v of [-1.7,1.7]){
    for(let i=0;i<=6;i++){
     const [u,k]=move(x,z,a,w*(i/6-.5),v)
     box(u,1.638,k,.188,3.24,.2,0xdfd4b9,a)
    }
    const [u,k]=move(x,z,a,0,v)
    box(u,3.16,k,w+.44,.268,.285,accent,a)
   }
   box(x,3.33,z,w+.5,.13,3.96,roof,a)
   for(let j=-3;j<=3;j++){
    const [u,k]=move(x,z,a,j*w/7.77)
    box(u,3.425,k,.151,.086,3.96,light,a)
   }
  })
  for(const v of [-1.7,1.7])for(let i=0;i<=6;i++){
   const [u,k]=move(x,z,a,w*(i/6-.5),v)
   blockers.push([u,k,u,k,.146,3.3,'pole'])
  }
 }
 // School-side pedestrian approach and paired crossing marks.
 if(!cfg.inTown)draw.push(()=>{
  const to=(cfg.southZ??drive[1])-(one?7:four?11:9),w=five?7.2:11.8
  patch('paving',X,.17,(b+to)/2,w,to-b+.18,0,0xe4dcca,[0,0,4,7])
  for(const s of [-1,1]){
   patch('paint',X+s*(w/2-.47),.187,(b+to)/2,.18,to-b,0,0x927961)
   for(let q=0;q<3;q++){
    const x=X+s*(w*.5+.42+q*1.07)
    box(x,.432,b+2.52,.238,.72,.238,metal)
    box(x,.697,b+2.52,.254,.069,.254,gold)
   }
  }
  if(!five){
   for(let j=-7;j<=7;j++)patch('paint',X-24,.067,to+j*.79-(four?1.02:0),4.9,.397,four?.043:0,white)
   for(const s of [-1,1])for(let j=0;j<2;j++){
    const u=X+s*(21+j*2.8)
    box(u,.43,b+4.01,2.36,.673,.972,0xbeb19a)
    box(u,.78,b+4.01,2.49,.119,1.02,light)
    box(u,.964,b+4.01,2.193,.303,.762,0x657d46)
   }
   for(let j=0;j<4;j++)patch('paint',X,.185,b-1.05-j*1.47,w,.083,0,0xbcad93)
  }
 })
 if(cfg.neighbours)cfg.neighbours({town,avenue,arcade,verge,bed,row,draw,plan})
 else if(one){
  for(let j=0;j<5;j++)town(1965+j*76,-1132+j*8.64,65,13.4,6+j%2,.105,2)
  for(let j=0;j<3;j++)town(1861,-1066+55*j,52,15,8,.09)
  town(2287,-1015,79,22,4,.093)
  town(2258,-967,22,65,4,.064)
  town(2287,-951,29,14,4,.19)
  town(2314,-947,18,32,4,.21)
  town(2271,-918,94,15,4,.076)
  avenue(1928,-1088,2298,-1049,36)
  avenue(1922,-912,2106,-912,18);avenue(2160,-912,2207,-912,5)
  avenue(1929,-1045,1915,-927,11)
  verge(1969,-1031,31,21);verge(1993,-915,145,4)
  verge(2171,-915,61,4);verge(2093,-1066,181,7,.089)
  row(1957,-1031,1979,-1031,3)
  arcade(2012,-975,53,PI/2)
  for(let j=0;j<2;j++)bed(2117,-1032+j*91,23,2.8,false)
 }else if(four){
  for(let j=0;j<7;j++){
   town(2035,-1881+j*39,67,14,j<3?11:6,.1)
   town(2130,-1878+j*37,82,14,j<3?12:6,.097)
  }
  town(2072,-1521,126,18,6,.089,0);town(2238,-1506,114,18,5,.07,0)
  town(2509,-1885,55,16,5,.12)
  for(let j=0;j<4;j++)town(2515,-1829+j*44,57,14,5,.223)
  avenue(2028,-1618,2180,-1572,16);avenue(2229,-1571,2360,-1566,14)
  avenue(2429,-1560,2600,-1546,17)
  avenue(2624,-1558,2648,-1882,34)
  row(2491,-1652,2491,-1597,6)
  row(2515,-1638,2515,-1576,5)
  verge(2500,-1612,47,93)
  for(let j=0;j<3;j++){
   verge(2568+j*25,-1667,19,179,.075)
   row(2568+j*25,-1738,2568+j*25,-1597,11)
  }
  verge(2311,-1567,75,5,.045)
  verge(2430,-1563,44,7,.044)
  bed(2300,-1590,62,5);bed(2429,-1591,36,5)
  arcade(2231,-1753,89,PI/2)
  // Sectioned bleachers overlooking the east straight.
  for(let j=0;j<6;j++){
   const [x,z]=move(2406,-1700,.221,37+j*.76,0)
   draw.push(()=>{
    box(x,.24+j*.188,z,.76,.42+j*.376,62,0xb0a698,.221)
    for(let k=-6;k<=6;k++){
     const [u,v]=move(x,z,.221,0,k*4.59)
     box(u,.483+j*.376,v,.564,.092,4.1,k%3?0x39596d:0xbdb991,.221)
    }
   })
  }
  blockers.push([...move(2406,-1700,.221,39,-31),...move(2406,-1700,.221,39,31),2.37,2.45,'wall'])
 }else{
  // Continuous hardscape spanning the old plot seam, including the gate.
  draw.push(()=>{
   patch('paving',1478,.136,-291,10.56,197,0,0xf4eedd,[0,0,3,61])
   patch('paving',1524,.132,-380,36,24,.06,0xe5d7be,[0,0,9,6])
  })
  bed(1523,-384,15,3,false);row(1427,-422,1453,-422,4)
 }
 const center=[(l+r)/2,(t+b)/2]
 const walks=cfg.walks|| (one?[[[2132,-904],[2132,-939]],[[2089,-944],[2089,-1039]],[[2011,-935],[2011,-1038]]]:
  four?[[[2397,-1559],[2397,-1597]],[[2228,-1593],[2374,-1593]],[[2460,-1601],[2460,-1822]]]:
  [[[1479,-194],[1479,-332]],[[1427,-280],[1476,-280]]])
 return {...cfg,street,plan,walks,extension:true,center,scale:3,overview:cfg.overview||[...center,-1.446,four?353:one?253:242,.842,2.3],
  materials:()=>materials(cfg),build(){
   if(five)poly('paving',[ring(l,-444,r,-344.99)],.007,0xddddd5,4.4)
   else for(const {p,w} of roads)eachLine(p,(x,z,u,v,a,d)=>{
    const m=(x+u)/2,n=(z+v)/2
    patch('paving',m,.003,n,d+1,w+6.3,a,0xd2cec1,[0,0,d/4,w/4])
    patch('road',m,.018,n,d+.5,w,a,white,[0,0,d/6,w/6])
    for(const s of [-1,1]){
     const [a1,b1]=move(m,n,a,0,.174*s),[a2,b2]=move(m,n,a,0,(w/2-.46)*s)
     patch('paint',a1,.033,b1,d,.13,a,0xe8b659);patch('paint',a2,.033,b2,d,.15,a,white)
    }
    for(let j=6;j<d-4;j+=12)for(const s of [-1,1]){
     const [A,B]=move(x,z,a,j,w*.25*s)
     patch('paint',A,.031,B,5,.14,a,white)
    }
   },false)
   for(const fn of draw)fn()
  }}
}
export const additional=plots.map(make)

