// East and south in metres from the same reference as district.py.
// The local image grid below is for recording measurements only.
import {inside} from './inside.js'
import {move,cos,sin,PI} from './geom.js'
export const px=(u,v)=>[1065+640*u/1200,-1780+700*v/1312]
export const flower=px(600,648)
export const polar=(a,r,s=0)=>move(...flower,a,r,s)
export const oval=(x,z,a,r,t,n=72)=>Array.from({length:n},(_,i)=>move(x,z,a,r*cos(i*PI*2/n),t*sin(i*PI*2/n)))
const rect=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
const road=(name,w,...p)=>({name,w,p,kind:'satellite'})
const site=(key,name,bounds,roads,center)=>({key,name,bounds,center,street:{roads,buildings:[]},trees:[],buildings:[],blockers:[],walks:[],plan:{boundary:bounds,fields:[],buildings:[]}})
const grove=(area,x,z,u,v,gap=9,jitter=0)=>{
 const n=Math.ceil(Math.hypot(u-x,v-z)/gap)
 for(let i=0;i<n;i++){
  const q=(i+.5)/n
  area.trees.push(['tree',x+(u-x)*q+jitter*sin(i*417.8),z+(v-z)*q+jitter*cos(i*11.08),.07*i,1])
 }
}
function block(s,p,h){s.buildings.push([p,h]);s.plan.buildings.push([p,h])}
const sw=px(146,1088),nw=px(292,166),se=px(830,1166),ne=px(968,242)
export const square=site('flower','梨花广场',rect(960,-2020,1730,-1030),[
 road('东升路北延',30,[1115,-1030],sw,nw,px(334,-410)),
 road('广场南路',22,px(-120,1057),sw,se,px(1205,1209)),
 road('广场北路',37,px(-124,119),nw,ne,px(1200,268)),
 road('广场东路',14,se,ne)
],flower)
export const pearRow=Array.from({length:6},(_,i)=>[-1,1].map(k=>move(...px(636-i*3.12,307+i*28.3),.11,k*24.4))).flat()
for(const [x,z] of pearRow)square.blockers.push([x,z,x,z,.67,1.5,'wall'])
export const petals=[
// The ends are asymmetric. Preserve the different widths and headings of the five wings.
 [509,521,23],[740,553,22.9],[746,738,22.6],[586,807,23.7],[454,699,22.7]
].map(([u,v,w])=>{
 const [x,z]=px(u,v),dx=x-flower[0],dz=z-flower[1]
 const a=Math.atan2(dz,dx),l=Math.hypot(dx,dz)
 const point=(t,scale=1,shift=0)=>{
  const k=cos(t),r=sin(t)
  // A rounded outer nose, full shoulders and a narrower root.
  return polar(a,l*.549+scale*l*.455*k+shift,w*scale*r*(1+.22*k-.08*k*k))
 }
 const ring=(scale=1,shift=0,n=64)=>Array.from({length:n},(_,i)=>point(i*2*PI/n,scale,shift))
 block(square,ring(.935),17.4)
 return {a,l,w,point,ring}
})
block(square,oval(...flower,0,17,17),15.8)
export const pool=oval(...px(594,636),.11,111,89,128)
const pond=[[450,948],[464,920],[502,925],[538,936],[575,924],[584,942],[609,947],[617,973],[605,986],[612,1001],[580,1021],[519,1014],[494,991],[462,977]].map(p=>px(...p))
const toPoint=([u,v])=>{
 const [x,z]=px(u,v),dx=x-flower[0],dz=z-flower[1]
 return [flower,polar(Math.atan2(dz,dx),Math.hypot(dx,dz)+4),6.1]
}
export const bridges=[[px(641,325),px(616,621),23],...[[371,566],[395,697],[813,629],[564,835]].map(toPoint)]
function distance(x,z,[u,v],[a,b]){
 const dx=a-u,dz=b-v,t=Math.min(1,Math.max(0,((x-u)*dx+(z-v)*dz)/(dx*dx+dz*dz)))
 return Math.hypot(x-u-dx*t,z-v-dz*t)
}
export function gardenWater(x,z,r,walking){
 if(x<1265||x>1504||z< -1540||z> -1225)return false
 if(inside(x,z,pond))return true
 return inside(x,z,pool)&&!(walking&&bridges.some(([p,q,w])=>distance(x,z,p,q)<w/2-r))
}
// Drop-off is just east of the marked crossing on the southern kerb.
const curbAngle=Math.atan2(ne[1]-nw[1],ne[0]-nw[0])
export const stopPoint=move(...nw,curbAngle,201)
export const curb=move(...stopPoint,curbAngle,0,16.14)
export const nearCurb=(x,z)=>Math.hypot(x-curb[0],z-curb[1])<5.4
square.plan.fields.push([pool,'#547978'],[pond,'#547978'])
square.walks.push([px(635,296),px(610,484)],[px(280,837),px(747,888)],[px(890,367),px(836,812)])
export const neighbours=[
 [571,-149,231,32,31],[1050,458,54,53,30],[1053,692,70,51,34],[975,925,42,96,46],
 [10,380,73,20,57],[-46,574,78,22,61],[-62,770,78,22,61],[30,978,70,18,56],
 [250,1292,68,17,63],[465,1313,70,18,65],[660,1343,74,18,60],[945,1342,80,18,57]
].map(([u,v,w,d,h])=>{
 const p=px(u,v),ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>move(...p,.11,i*w/2,j*d/2))
 block(square,ring,h);return {p,w,d,h}
})
// Paving outlines digitised against the same 1200x1312 reference as the roof.
// The two garden courts flank a broad fan which narrows towards the water.
const plot=(...pts)=>pts.map(p=>px(...p))
export const aprons=[
 plot([499,252],[577,262],[580,234],[706,248],[703,277],[759,284],[741,442],[698,467],[649,487],[617,519],[603,539],[570,537],[540,479],[489,407]),
 plot([422,244],[485,252],[471,393],[450,377],[406,363]),
 plot([785,287],[848,295],[835,422],[810,417],[764,436]),
 plot([315,233],[429,245],[414,362],[366,350],[293,350]),
 plot([842,297],[936,307],[920,438],[827,422]),
 plot([389,421],[420,395],[499,425],[467,458],[407,442]),
 plot([693,469],[778,435],[844,446],[801,500],[762,501]),
 plot([286,773],[390,782],[445,827],[278,807]),
 plot([653,818],[842,834],[835,901],[663,880]),
 plot([950,291],[1150,313],[1201,402],[1177,1047],[1053,1110],[835,1091]),
 plot([-94,180],[238,217],[121,1025],[-97,998]),
 plot([373,-214],[1048,-149],[1032,177],[347,108]),
 plot([231,1148],[825,1211],[1048,1234],[1041,1390],[182,1390])
]
export const greenBeds=[
 plot([182,310],[211,314],[168,604],[139,600]),
 plot([127,670],[157,674],[112,976],[83,972]),
 plot([987,358],[1000,360],[958,635],[943,633]),
 plot([930,707],[947,709],[930,817],[913,815]),
 plot([350,1186],[778,1234],[773,1266],[344,1218]),
 plot([327,258],[385,264],[377,331],[313,324]),
 plot([872,318],[908,323],[895,405],[862,401]),
 plot([488,-16],[582,-7],[574,42],[482,27]),
 plot([741,7],[820,16],[808,72],[732,59]),
 plot([420,54],[591,76],[587,134],[392,113]),
 plot([718,90],[918,122],[906,167],[716,143])
]
export const gardens=[
 [[303,350],[379,354],[454,380],[501,408],[544,457],[575,520]],
 [[920,439],[837,429],[775,431],[708,454],[660,481],[608,528]],
 [[381,354],[365,377],[366,424],[403,514]],
 [[858,429],[851,471],[804,549]],
 [[381,693],[364,714],[389,764],[428,823]],
 [[286,822],[258,911],[233,1010],[219,1040]],
 [[427,838],[507,878],[574,886],[624,864],[667,840]],
 [[247,1003],[337,956],[379,904],[489,878],[585,894],[639,937],[647,1014],[615,1069]],
 [[324,867],[327,922],[381,968],[439,998],[483,1043],[603,1052],[703,1003],[786,933]],
 [[732,868],[763,911],[764,1011],[809,1058]],
 [[327,559],[397,573]],[[790,633],[882,633]]
].map(p=>plot(...p))
const treeless=(x,z)=>inside(x,z,pool)||inside(x,z,pond)
 ||aprons.some(r=>inside(x,z,r))&&!greenBeds.some(r=>inside(x,z,r))
 ||gardens.some(p=>p.some((b,i)=>i&&distance(x,z,p[i-1],b)<3))
 ||bridges.some(([a,b,w])=>distance(x,z,a,b)<w*.5+1)
 ||square.street.roads.some(({p,w})=>p.some((v,i)=>i&&distance(x,z,p[i-1],v)<w/2+2))
 ||neighbours.some(({p,w,d})=>{
  const a=x-p[0],b=z-p[1]
  return Math.abs(a*cos(.11)+b*sin(.11))<w/2+2&&Math.abs(b*cos(.11)-a*sin(.11))<d/2+2
 })
square.plan.fields.push(...aprons.map(p=>[p,'#b2aa96']),...greenBeds.map(p=>[p,'#52715b']))
// Plant the strips bordering the paths, leaving the central pedestrian axis,
// the street at the south of the basin and both parking courts open.
for(const [l,t,r,b,gap] of [
 [210,373,346,755,10],[335,466,404,702,8],[845,453,924,820,9],
 [415,452,533,524,8],[716,485,815,549,8],
 [208,875,787,1085,10],[478,256,504,420,9],[750,297,777,424,8],
 [387,678,819,805,10],[352,445,427,752,10],
 [337,-342,499,98,12],[832,-347,969,142,13]
]){
 for(let v=t;v<b;v+=gap*1.87)for(let u=l;u<r;u+=gap*1.87){
  const [x,z]=px(u+gap*sin(v+u),v+.76*gap*cos(v-u))
  square.trees.push(['tree',x,z,.05*u,1])
 }
}
for(const [x,z,u,v]of [[195,319,154,594],[141,681,98,970],[993,362,950,631],[938,710,923,810],[352,1200,775,1250],[295,805,849,869],[268,850,836,911],[186,1051,767,1119],[313,230,206,1017],[349,228,542,248],[771,279,904,296],[482,108,585,119],[742,139,874,153],[438,256,419,361],[835,305,817,419],[384,66,564,94],[753,109,907,129]])
 grove(square,...px(x,z),...px(u,v),9.2,.47)
square.trees=square.trees.filter(([,x,z])=>!treeless(x,z)&&
 Math.hypot(x-flower[0],(z-flower[1])*1.16)>117&&distance(x,z,px(280,837),px(860,901))>7)
// Station building and square are rotated with the rail alignment.
export const stationPoint=(u,v)=>move(-4349,4366,.738,u,v)
export const station=site('southRail','砀山南站',rect(-4665,4010,-3990,4650),[
 road('站前大道',21,[-4025,4010],stationPoint(0,-167),stationPoint(0,-48)),
 road('站前路',17,stationPoint(-198,-167),stationPoint(198,-167)),
 road('落客区',12,stationPoint(-140,-167),stationPoint(-140,-48),stationPoint(140,-48),stationPoint(140,-167))
],stationPoint(0,0))
block(station,[[-71,-18],[71,-18],[71,18],[-71,18]].map(p=>stationPoint(...p)),16)
station.blockers.push([...stationPoint(-320,21),...stationPoint(320,21),.42,1.9,'wall'])
station.walks.push([stationPoint(-65,-26),stationPoint(65,-26)],[stationPoint(-34,-142),stationPoint(-34,-57)])
for(const k of [-1,1]){
 for(let i=0;i<6;i++){
  const [x,z]=stationPoint(k*(27+2*Math.sin(i)), -64-i*16)
  station.trees.push(['tree',x,z,.075*i,k])
 }
 for(const r of [43,55,83,98,113,125,159,172])grove(station,...stationPoint(k*r,-152),...stationPoint(k*r,-60),10,1)
 grove(station,...stationPoint(k*68,-36),...stationPoint(k*128,-36),10)
}
import {jin,marketScenes} from './market-plan.js'
export const landscapes=[square,station,jin]
export const landscapeAt=(x,z)=>landscapes.find(({bounds:[[l,t],,[r,b]]})=>x>=l&&x<=r&&z>=t&&z<=b)
export const scenes=[
 ['梨花广场',[...flower,-1.719,216,.463,6],[...stopPoint,curbAngle],[...px(623,375),1.676,.077]],
 ['北关牌楼',[-69,-686.96,3.111,18.5,-.232,6.28],[-30,-688,3.111],[-51,-687.5,3.111,.194]],
 ['梨王阁',[-83,-560,-.083,56,-.14,10.1],[-25,-574,-1.52],[-116,-541,-.42,.11]],
 ['万达广场',[48,46,.834,91,.067,13.95],[-4,0,0],[28,26,.81,.18]],
 ['砀山南站',[...stationPoint(0,0),2.142,130,.114,7.8],[...stationPoint(0,-48),.738],[...stationPoint(-13,-33),1.958,.14]],
 ['音乐喷泉',[...px(600,737),-1.714,129,.163,6.2],[...stopPoint,curbAngle],[...px(608,818),-1.67,.061]],
...marketScenes
]
