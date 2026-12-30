// Keep surveyed town footprints and the existing street graph. Only the three
// districts outside the original edge need extra road and ground meshes.
import {make} from './additional.js'
import district from './district.json' with {type:'json'}
import data from './data.json' with {type:'json'}
import lanes from './lanes.json' with {type:'json'}
import {move,patch,box,pole,quad,wall,PI,cos,sin,hypot} from './geom.js'

const ring=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
const road=(name,w,...p)=>({name,w,p,kind:'satellite'})
const stone=0xe7ddc6,slate=0x455760,brass=0xe7bb76,white=0xfaf7eb
const embedded={inTown:true,roads:[],neighbours(){},level:3.22}
const rebuilt=new Set()
export {rebuilt as campusBlocks}
function teaching({hall},id,label,pitched=false){
 const [p,f]=district.bld[id]
 const [[x,z],[u,v],,[m,n]]=p,w=hypot(u-x,v-z),d=hypot(m-x,n-z)
 const a=Math.atan2(v-z,u-x)+(w<d?PI/2:0)
 const mid=i=>p.reduce((r,q)=>r+q[i],0)/4
 hall(label,mid(0),mid(1),Math.max(w,d),Math.min(w,d),f,a,pitched,p)
 rebuilt.add(id)
}
function pitch({plan},i){
 const [x,z]=lanes.courts[i]
 plan.fields.push([ring(x-29.5,z-14.5,x+29.5,z+14.5),'#438660'])
}
// A recessed entry and sliding grille. Keep the centre lane clear on both sides.
function portal({draw,plan},x,z,a,brick,sloped){
 const at=(u,v=0)=>move(x,z,a,u,v)
 const block=(u,v,h,w,d,t,c,m='build')=>{
  const [X,Z]=at(u,v);box(X,h,Z,w,t,d,c,a,m)
 }
 for(const s of [-1,1])plan.blockers.push([...at(6.15*s),...at(6.15*s),.58,4.7,'wall'])
 draw.push(()=>{
  for(const s of [-1,1]){
   const u=s*6.15
   block(u,0,2.37,1.02,1.61,4.74,brick)
   block(u,0,.42,1.23,1.85,.83,slate)
   block(u,.831,2.51,.44,.09,2.82,stone)
   block(u,.924,3.45,.24,.19,.57,0xffe1a3,'glow')
   for(let j=0;j<9;j++){
    const t=s*(5.48-j*.18)
    block(t,0,.81,.045,.09,1.42,slate,'detail')
    const [p,q]=at(t),[r,k]=at(t+s*.17)
    pole(p,.21,q,r,1.38,k,.026,slate,5,.026,'detail')
   }
   block(s*4.78,0,1.52,1.72,.124,.08,slate)
   block(s*4,0,.84,.213,.229,1.66,slate)
   block(s*4,.13,1.26,.13,.04,.22,brass)
  }
  block(0,0,4.87,13.74,1.74,1.33,brick)
  block(0,0,4.17,13.88,1.92,.16,stone)
  block(0,0,5.58,14.42,2.34,.22,slate)
  wall('campusPlate',...at(0,.9),a,10.76,4.39,1.03,white)
  if(sloped){
   const xyz=(u,v,h)=>{const [X,Z]=at(u,v);return [X,h,Z]}
   for(const s of [-1,1]){
    quad('build',xyz(-7.47,s*1.44,5.66),xyz(7.47,s*1.44,5.66),xyz(7.47,0,6.52),xyz(-7.47,0,6.52),0x834b38)
    block(0,s*1.46,5.65,15,.12,.14,0x974c32)
   }
   block(0,0,6.54,15.26,.17,.21,0x8c4f39)
  }else for(let j=-8;j<=8;j++)block(j*.81,0,5.78,.18,2.76,.2,stone)
 })
}
function seats({draw,plan},x,z,n,a=0){
 const at=(u,v)=>move(x,z,a,u,v)
 plan.blockers.push([...at(-n*1.56,0),...at(n*1.56,0),.4,.88,'wall'])
 draw.push(()=>{
  for(let j=0;j<n;j++){
   const u=(j-(n-1)/2)*3.17
   for(const k of [-1,1]){
    const [X,Z]=at(u+k*.94,0)
    box(X,.254,Z,.22,.44,.57,slate,a)
   }
   for(let i=-2;i<=2;i++){
    const [X,Z]=at(u,i*.115)
    box(X,.5,Z,2.88,.113,.096,i%2?0x98603a:0xbd8652,a)
   }
  }
 })
}
function flagcourt({draw,plan},x,z){
 plan.blockers.push([x-1.84,z,x+1.84,z,.99,1.1,'wall'])
 draw.push(()=>{
  for(let i=0;i<3;i++)box(x,.11+i*.17,z,5.4-i*.59,.186,2.94-i*.56,0xb0ada5)
  for(const s of [-1,0,1]){
   const u=x+s*1.59,h=s?9:10.5
   pole(u,.51,z,u,h,z,.083,0xbcc1c0,8,.051)
   box(u,.74,z,.24,.39,.24,slate)
   box(u,h,z,.136,.15,.136,brass)
  }
  // A narrow run of pavers across the front of the podium.
  for(let j=-5;j<=5;j++)patch('paving',x+.83*j,.121,z+2.1,.816,.58,0,0xd1bfaf)
 })
}
const experimental=make({...embedded,key:'experimental',name:'实小',title:'砀山县实验小学 · 本部',address:'北河西路 · 穿楼北门',gate:'北门',
 bounds:ring(-396,-318,-326,-190),yard:[-389,-294,-330,-202],drive:[-353.9,-302.37-328.6*8.66/486.95,PI/2],
 plate:'砀山县实验小学',plaque:'#803928',roof:slate,accent:0x984831,
 overview:[-360,-248,1.68,122,.83,3],walks:[[[-353.9,-298],[-354.32,-279]],[[-381,-276],[-381,-219]]],
 layout(ctx){
  const {add,plan,draw,row}=ctx
  for(const [,p,f,,id,style] of data.bld)if(style==='school')plan.buildings.push([p,f*3.08+1.1,id===407?'北门教学楼':'南翼'])
  plan.fields.push([ring(-380,-278,-348,-219),'#699059'],[ring(-346,-274,-331,-219),'#66928d'])
  // The court, track and classroom facades are already in the town mesh.
  seats(ctx,-382,-247,5,PI/2)
  flagcourt(ctx,-362,-214)
  row(-385,-270,-385,-221,7)
  draw.push(()=>{
   patch('paving',-361,.071,-297.44,40.83,7.64,.01746,0xe0d9cc,[0,0,12,2.3])
   for(let j=-3;j<=3;j++)patch('paint',-354+j*.81,.088,-297.43,.078,7.6,.01746,0xa89a89)
   for(const sign of [-1,1]){
    const z=-248.5+sign*19.75
    for(const x of [-366.45,-361.55]){
     pole(x,.048,z,x,2,z,.059,white,7)
     pole(x,2,z,x,.048,z+sign*1.15,.039,white,7)
    }
    pole(-366.45,2,z,-361.55,2,z,.059,white,7)
    for(let i=1;i<24;i++){
     const x=-366.45+i*4.9/24
     pole(x,1.964,z,x,.07,z+sign*1.15,.011,0xd5d3bc,3,.011,'detail')
    }
    for(let i=1;i<=9;i++)box(-364,2-i*.192,z+sign*i*.112,4.9,.016,.018,white,0,'detail')
   }
  })
  for(const sign of [-1,1])for(const x of [-366.45,-361.55])plan.blockers.push([x,-248.5+sign*19.75,x,-248.5+sign*20.9,.066,2,'pole'])
  add('北门通道',-353.9,-301,PI/2)
  Object.assign(plan.spots[0],{view:[-350.75,-293.4,1.49,12,.116,2.61],portraitDistance:14.7})
  add('小足球场',-364,-244,-1.55,32,.33,3.4)
  add('操场看北楼',-359,-259,-1.68,25,.19,3.62)
  add('篮球场',-338,-244,-1.55,33,.61,2)
 }
})
const west=make({...embedded,key:'westPrimary',name:'西关小学',title:'砀城西关小学',address:'红山路 · 西关小学外巷',gate:'西门',
 bounds:ring(-1179,211,-1062,273),yard:[-1145,218,-1065,264],drive:[-1170.162,250.7371,.13263],
 plate:'西关小学',plaque:'#803a2b',roof:0x814433,accent:0xaa5941,overview:[-1105,241,-.99,111,.79,3],
 walks:[[[-1154,252.3],[-1135,254.8]],[[-1125,262],[-1078,262]]],
 layout(ctx){
  teaching(ctx,1645,'北教学楼',true)
  pitch(ctx,0)
  portal(ctx,-1144,250.81,PI/2,0x954e3c,true)
  seats(ctx,-1108,262,5)
  ctx.row(-1128,264,-1093,264,5)
  ctx.add('西门',-1154.5,250,.088,12,.13,3)
  ctx.add('球场边线',-1118,251,-.62,14,.27,2.5)
  ctx.add('北教学楼',-1102,240,-1.32,16,.161,4.16)
 }
})
const sixth=make({...embedded,key:'sixth',name:'六中',title:'砀山县民族学校 · 第六中学',address:'道北路 · 小学部南侧',gate:'南门',
 bounds:ring(-166,675,-77,812),yard:[-160,678,-82,785],drive:[-117.0682,799.5892,-1.49307],
 plate:'砀山县民族学校',plaque:'#335657',roof:0x45605e,accent:0x99553f,overview:[-121,730,-1.33,142,.845,3],
 walks:[[[-116,788],[-112.9,746]],[[-151,722],[-101,724]]],
 layout(ctx){
  teaching(ctx,1643,'北教学楼');teaching(ctx,238,'南教学楼',true);teaching(ctx,777,'东楼')
  pitch(ctx,1);portal(ctx,-115.92,784.83,.07773,0x586f70,false)
  ctx.bed(-140,767,30,3.2);ctx.bed(-98,745,14,3.2)
  seats(ctx,-140,764,4)
  ctx.row(-87,751,-87,771,3)
  flagcourt(ctx,-99,760)
  ctx.draw.push(()=>{
   patch('paving',-139,.081,755,37,22,.02,0xd7c8b2,[0,0,10,6])
   patch('paving',-98,.081,759,21,22,.02,0xe5daca,[0,0,6,6])
   for(const s of [-1,1])patch('paving',-115.91+s*5.52,.112,784.7,5.92,7.45,.078,0xdcccb7,[0,0,2,2])
  })
  ctx.add('小学部南门',-116.64,794,-1.49307)
  Object.assign(ctx.plan.spots[0],{view:[-116,785,-1.493,14.2,.122,3.55],portraitDistance:21})
  ctx.add('南院',-132,751,-1.47,11,.245,3)
  ctx.add('北院球场',-130,701,-1.92,22,.21,4.2)
  ctx.add('东楼',-101,717,-.05,17,.26,3)
 }
})
// The smaller site has a diagonal spine and a narrow playfield to its east.
const gucheng=make({key:'gucheng',name:'古城小学',title:'砀山县古城小学 · 实小古城校区',address:'砀郡路一带 · 校址推绘',plate:'砀山县古城小学',gate:'西门',westDoor:-1651,southZ:-1473,
 bounds:ring(-816,-1785,-234,-1276),yard:[-524,-1716,-352,-1500],entry:-446,drive:[-551,-1651,0],
 plaque:'#793e31',roof:0x8e523d,accent:0xb57452,level:3.56,overview:[-437,-1607,-1.89,208,.754,2.5],
 roads:[road('古城小学西门路',14,[-551,-1473],[-551,-1651],[-551,-1741]),road('古城小学门前路',16,[-816,-1400],[-743,-1400],[-596,-1473],[-446,-1473],[-346,-1473]),
  road('校东路',17,[-361,-1298],[-346,-1473],[-309,-1745]),road('校北路',18,[-309,-1745],[-528,-1745],[-796,-1694])],
 walks:[[[-446,-1492],[-446,-1540]],[[-505,-1579],[-493,-1625]],[[-410,-1524],[-388,-1638]]],
 layout(ctx){
  const {hall,track,court,bed,row,add}=ctx
  portal(ctx,-524,-1651,PI/2,0x965338,true)
  add('西门',-535,-1651,0,14,.13,3.1)
  ctx.plan.spots.unshift(ctx.plan.spots.pop())
  ctx.draw.push(()=>patch('paving',-518,.092,-1651,51,10,0,0xe1d8cc,[0,0,17,3]))
  hall('西教学楼',-443,-1654,90,13,4,1.77,true)
  hall('北连楼',-391,-1659,76,11,3,.194,true)
  hall('东教学楼',-366,-1615,48,9.5,3,1.765,true)
  hall('小礼堂',-487,-1627,35,14,2,.156,true)
  hall('综合楼',-489,-1682,42,13,3,.135)
  hall('风雨操场',-492,-1565,41,54,2,.172)
  track(-414,-1583,24,27,.193)
  bed(-401,-1641,34,3.1)
  row(-518,-1701,-518,-1661,5);row(-518,-1641,-518,-1519,11);row(-390,-1521,-372,-1618,10)
  // Tree pockets along the fence leave the diagonally set track and teaching court open.
  flagcourt(ctx,-478,-1514)
  seats(ctx,-457,-1572,6,1.76)
  bed(-399,-1514,43,4.2);bed(-489,-1599,30,3.2)
  bed(-463,-1707,63,3.6)
  court(-364,-1554);court(-364,-1521)
  ctx.draw.push(()=>{
   for(let j=-4;j<=4;j++)patch('paving',-446+j*1.53,.083,-1523,1.51,45,0,j%2?0xdac4a6:0xebdecb,[0,0,.6,14])
   patch('paving',-410,.077,-1549,70,119,.192,0xcbc0b0,[0,0,17,34])
  })
  add('连楼内院',-475,-1650,-.74,31,.32,3.1)
  add('东侧跑道',-413,-1567,-1.333,56,.4,2.8)
  add('礼堂前',-486,-1608,-1.39,20,.24,3)
 },
 neighbours({town,verge,avenue,row,arcade}){
  for(let i=0;i<4;i++){
   town(-293,-1420+i*35,74,13,6,.112)
   town(-736,-1671+i*42,81,15,3,.085)
  }
  for(let i=0;i<4;i++){
   verge(-670+i*29,-1609,24,171,.098)
   row(-670+i*29,-1684,-670+i*29,-1536,11)
  }
  verge(-455,-1368,148,138,.083)
  for(let j=0;j<4;j++)row(-508+34*j,-1432,-508+34*j,-1304,10)
  avenue(-515,-1488,-471,-1488,6);avenue(-418,-1488,-367,-1488,6)
  avenue(-330,-1457,-344,-1300,15);avenue(-325,-1497,-296,-1717,22)
  avenue(-526,-1727,-348,-1727,17)
  arcade(-471,-1650,24,1.72)
  verge(-706,-1502,41,51);verge(-600,-1348,81,98,.033)
  avenue(-731,-1386,-592,-1451,14)
  row(-302,-1686,-302,-1507,15)
  for(let j=0;j<4;j++)town(-268,-1680+j*48,52,14,4,.16)
 }
})
// Blue oval, outdoor courts, two linked classroom bars and an eastern plaza.
const fuxiao=make({key:'fuxiao',name:'砀师附小',title:'砀师附小 · 新校区',address:'润达路一带 · 校址推绘',plate:'砀师附小',gate:'校门',
 bounds:ring(-818,1350,-117,1855),yard:[-656,1610,-212,1761],entry:-311,drive:[-311,1788,-PI/2],
 plaque:'#285363',blue:true,roof:0x395b6c,accent:0x945342,level:3.76,overview:[-434,1685,-1.45,329,.826,4],
 roads:[road('附小北侧连接道',18,[-540,1350],[-540,1448],[-780,1448]),road('附小西侧连接道',18,[-780,1448],[-780,1788]),
  road('润达路',22,[-780,1788],[-311,1788],[-178,1788]),road('附小东侧路',18,[-178,1788],[-178,1372]),
  road('附小北街',13,[-540,1448],[-178,1448])],
 walks:[[[-311,1774],[-311,1662]],[[-436,1723],[-345,1723]],[[-570,1744],[-570,1622]]],
 layout(ctx){
  const {hall,track,court,bed,row,add,draw}=ctx
  track(-610,1686,33,34,0)
  for(const x of [-557,-539])for(const z of [1648,1711])court(x,z)
  hall('风雨操场',-495,1645,44,34,2)
  hall('综合楼',-486,1704,60,26,4)
  hall('西教学楼',-411,1642,52,14,4)
  hall('中教学楼',-353,1642,51,14,4)
  for(const z of [1700,1744])hall('南院教学楼',-390,z,96,14,4)
  for(const x of [-434,-346])hall('底层连廊',x,1722,29,5,1,PI/2)
  hall('北院教学楼',-284,1644,65,16,4)
  hall('东楼',-232,1642,20,39,4)
  hall('东教学楼',-254,1715,57,16,4)
  hall('艺体楼',-254,1746,59,13,3)
  row(-649,1621,-649,1749,14);row(-572,1622,-572,1744,12)
  row(-294,1681,-294,1747,7);row(-326,1681,-326,1747,7)
  bed(-413,1668,78,5.2);bed(-366,1721,21,4.8)
  bed(-490,1677,33,3.2);bed(-248,1685,44,4.8)
  flagcourt(ctx,-311,1664)
  draw.push(()=>{
   for(let j=-4;j<=4;j++)patch('paving',-311+j*2.14,.114,1719,2.12,81,0,j%2?0xe8dcc8:0xd1c1ae,[0,0,1,27])
   for(let j=-3;j<=3;j++)patch('paint',-311,.138,1719+j*11,19.23,.14,0,0x97896d)
   for(let i=0;i<32;i++){
    const a=PI*i/16
    patch('paint',-311+7*cos(a),.147,1684+7*sin(a),1.44,.32,a+PI/2,0xaf6843)
   }
  })
  // Short sprint lanes, south of the ball courts.
  ctx.plan.fields.push([ring(-566,1735,-454,1753),'#5b8ab1'])
  draw.push(()=>{
   patch('solid',-510,.094,1744,112,18,0,0x5381a0)
   for(let j=-6;j<=6;j++)patch('paint',-510,.12,1744+j*1.28,109,.078,0,white)
   for(const x of [-560,-460])patch('paint',x,.124,1744,.094,15.44,0,white)
  })
  add('升旗广场',-311,1698,-1.55,49,.265,3.5)
  add('蓝色跑道',-610,1700,-1.42,91,.557,2.4)
  add('教学楼内院',-394,1727,-1.384,13,.19,4)
 },
 neighbours({town,avenue,verge,arcade,row}){
  for(let i=0;i<4;i++)for(let j=0;j<4;j++)town(-477+j*76,1476+i*34,58,13.6,6+i%2)
  for(let j=0;j<3;j++)town(-714,1517+j*52,59,18,6,.01)
  for(let j=0;j<4;j++)town([-696,-606,-439,-290][j],1395,69,16,9)
  town(-697,1712,36,52,4);town(-724,1643,42,17,3)
  avenue(-749,1771,-335,1771,42);avenue(-288,1771,-211,1771,8)
  avenue(-727,1805,-202,1805,46);avenue(-193,1465,-193,1756,29)
  avenue(-765,1471,-765,1740,24)
  verge(-594,1535,117,118);verge(-518,1822,376,18)
  for(let i=0;i<5;i++)row(-639+i*22,1481,-639+i*22,1589,9)
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   const x=-477+j*76,z=1493+i*34
   verge(x,z,47,7);row(x-22,z,x+22,z,5)
  }
  row(-752,1469,-553,1469,18);row(-513,1463,-206,1463,29)
  row(-681,1490,-681,1659,14)
  verge(-704,1662,71,24);verge(-725,1749,94,11)
  row(-762,1748,-679,1748,9)
  arcade(-388,1684,86,0);arcade(-283,1674,35,0)
 }
})
// Candidate campus within the catchment. Do not treat the service area
// as a surveyed school boundary. The gate lines up with the south street.
const third=make({key:'third',name:'三小',title:'砀城第三小学 · 本部推绘',address:'砀郡路以北 · 候选校址',gate:'校门',plate:'砀城第三小学',
 bounds:ring(1170,-2760,2110,-2190),yard:[1768,-2664,1972,-2498],entry:1877,drive:[1877,-2471,-PI/2],
 plaque:'#54382e',roof:0x355d60,accent:0xb16b49,level:3.57,overview:[1870,-2581,-1.22,215,.823,3],
 roads:[road('三小西侧连接道',20,[1243.1333333333332,-2190],[1286,-2471],[1318,-2720]),
  road('三小门前路',16,[1286,-2471],[1877,-2471],[1996,-2471]),road('三小东侧路',19,[1996,-2209],[1996,-2471],[1996,-2722])],
 walks:[[[1877,-2486],[1877,-2520]],[[1783,-2567],[1904,-2567]],[[1910,-2518],[1910,-2644]]],
 layout(ctx){
  const {hall,track,bed,add,row,draw}=ctx
  hall('北教学楼',1849,-2634,122,13.6,4,.014)
  hall('中教学楼',1845,-2588,110,13,4,.012)
  hall('西楼',1781,-2611,58,11,3,1.59)
  hall('综合楼',1792,-2548,32,15,3,.012)
  hall('活动室',1896,-2546,13,34,2)
  track(1939,-2568,25,31,.012)
  row(1776,-2532,1776,-2504,4);row(1796,-2655,1958,-2655,16)
  row(1968,-2642,1968,-2508,16)
  bed(1850,-2611,66,4);bed(1808,-2507,46,4)
  flagcourt(ctx,1865,-2576)
  seats(ctx,1909,-2552,7,PI/2)
  row(1809,-2571,1852,-2571,6)
  row(1827,-2507,1858,-2507,4)
  row(1894,-2509,1953,-2509,7)
  bed(1830,-2571,46,3.3)
  bed(1925,-2509,63,3.3)
  // Softball practice square with a foul arc outside the four bases.
  const o=[1847,-2522],step=15.45
  ctx.plan.fields.push([ring(1815,-2562,1886,-2513),'#488073'])
  draw.push(()=>{
   patch('solid',1850,.12,-2538,70,47,0,0x477964)
   const xy=a=>[o[0]+step*cos(a),o[1]+step*sin(a)]
   const p=[o,xy(-PI/4),[o[0],o[1]-step*Math.SQRT2],xy(-PI*.75)]
   for(let j=0;j<48;j++){
    const a=-.75*PI+(j+.5)*PI/96
    patch('paint',o[0]+34*cos(a),.16,o[1]+34*sin(a),1.16,.096,a+PI/2,white)
   }
   for(const s of [-1,1]){
    const a=-PI/2+s*PI/4
    patch('paint',o[0]+17*cos(a),.17,o[1]+17*sin(a),34,.13,a,white)
   }
   for(const [j,[x,z]]of p.entries()){
    const [u,v]=p[(j+1)%4]
    patch('solid',(x+u)/2,.14,(z+v)/2,step,2.09,Math.atan2(v-z,u-x),0xb96c49)
    patch('paint',(x+u)/2,.18,(z+v)/2,step,.119,Math.atan2(v-z,u-x),white)
    box(x,.182,z,.68,.056,.68,white,PI/4)
   }
   for(let j=0;j<19;j++)patch('paint',1847+2.1*cos(j*PI*2/19),.16,-2533+2.1*sin(j*PI*2/19),.75,.105,j*PI*2/19+PI/2,white)
  })
  add('软式棒垒球场',1847,-2530,-1.57,33,.651,2)
  add('教学楼内院',1843,-2602,-1.95,13,.22,3)
  add('东操场',1939,-2566,-1.58,78,.657,2)
 },
 neighbours({town,verge,avenue,arcade,row}){
  for(let j=0;j<5;j++){
   town(1415+j*104,-2402,80,16,9,.022)
   town(1402+j*104,-2337,74,16,8,.025)
   town(1397+j*104,-2275,80,15,7,.04)
  }
  for(let i=0;i<3;i++)town(1458+i*103,-2615,83,15,10)
  verge(1495,-2557,239,61);verge(1733,-2574,26,151)
  row(1733,-2645,1733,-2504,14)
  avenue(1322,-2451,1958,-2451,49);avenue(1778,-2486,1851,-2486,7)
  avenue(1906,-2486,1960,-2486,6);avenue(2012,-2682,2012,-2232,36)
  arcade(1800,-2611,30,PI/2)
 }
})
export const urban=[experimental,west,sixth,gucheng,fuxiao,third]
