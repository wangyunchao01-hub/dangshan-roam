import {cityWide} from './jt-mode.js'
import {landscapes,scenes} from './landmark-plan.js'
import riverCourse from './river-course.json' with {type:'json'}
import {schoolLinks,fences,guardrails} from './school-links.js'
import {schoolPath,schoolArrival} from './citydrive.js'
import {venues,seeVenue} from './venues.js'
import data from './data.json'
import district from './district.json'
import compounds from './compounds.json'
import parks from './civic-space.js'
import satellite from './district-sat.png'
import {nearest,route} from './routes.js'
import {entranceApproach} from './physics.js'
import eastTile from './east-sat.png'
import {schools,schoolAt} from './satellites.js'
import {cityNetwork as roads} from './region.js'
import {PI,sin,cos,atan2,hypot,max,min} from './geom.js'
const $=id=>document.getElementById(id)
// The first four fields are always drivable. Optional camera targets are
// independent of the road network, e.g. the upper floors or river pavilion.
const pts=[
 ['北河西路',-334,-308,.01848],['隅子口',-40,-.5,.008],
 ['万达广场',-2,-43,1.51],['文化街',-134,56,1.529],
 ['步行街',105,-104,-.03],['梨花里',207,173,1.54],
 ['北关桥',-24,-318,-1.625],['东关桥',492,9,.028],
 ['南关桥',14,331,1.559],['西关桥',-528,0,PI],
 ['实验小学',-356,-308,0,[-350.4,-294,1.29,18.5,.125,5.05]],
 ['香港商城',-222,144,0,[-222.24,137.56,-1.53,15.6,.117,5.35]],
 ['好又多',-42,-4,0,[-30,-21,-2.44,49,.15,10.8]]
]
// Approaches are measured from the centre of the opening, never from a
// nearby junction. The default right-lane placement would miss narrow gates.
function approach(title,[x,z],yaw,back,focus){
 return [title,x-back*cos(yaw),z-back*sin(yaw),yaw,focus]
}
const westYaw=district.gateWest[2]-PI
const west=approach('西关牌楼',district.gateWest,westYaw,31,
 [...district.gateWest.slice(0,2),westYaw,29,.125,6.45])
const hasGate=i=>!!compounds.marked?.[compounds.stops[i][1]]
const gateKind=i=>hasGate(i)?'地图门标':'道路接入口'
const entryColor=marked=>marked?'#ffda81':'#8de2d9'
// Spread nearby numbers away from one another without changing the
// measured road points, the hit targets or the navigation destinations.
function courtLabels(scale){
 const out=[]
 for(const [,id] of compounds.stops){
  const [x,z]=compounds.gates[id]
  let u=x,v=z
  for(let n=0;n<96;n++){
   const radius=scale*34*Math.ceil(n/16)
   u=x+radius*cos(PI*n/8);v=z+radius*sin(PI*n/8)
   if(absInBounds(u,v)&&out.every(([a,b])=>hypot(a-u,b-v)>scale*32))break
  }
  out.push([u,v])
 }
 return out
}
function absInBounds(x,z){return x>=-1710&&x<=1400&&z>=-1350&&z<=1040}
const estateRoads=roads.filter(r=>r.kind==='estate')
const outer=[
 ['砀山古城',-26,-594,-1.59,[-153,-596,-1.19,235,.48,5]],
 ['梨王阁',-24,-557,1.57,[-78,-556.7,-2,52,.18,12]],
 ['梨都路',124,-1076,.2],['红山路',-1149,-19,1.66],
 ['道北路',11,798,.13],['东升路',932,126,1.68],
 ['健康路',-818,534,-1.46],['宴嬉路',-250,-670,.16],
 ['古黄路',578.58,-823.77,1.59],['振兴商业街',-990,611,3.15],
 ['春天里',...(()=>{const p=nearest(-1001,-785);return [p.x,p.z,p.a]})(),[-1018,-810,-1.26,286,.74,11]],
 ['东南内环路',407,490,-.253,[407,493,-1.1,306,.65,3]],
 ['北关牌楼',-28,-688,PI-.03082,[...district.gate.slice(0,2),PI-.031,27,.102,6.6]],west
]
// Park markers point to the landscape, the routing endpoints to real car
// lanes in the simulation. The final three stops are neighbourhood access roads.
const greenStops=[
 ['北岸球场',194,-597,-1.18,103,.53],
 ['东北弧形台',443,-405,-.89,104,.53],
 ['东岸园林',565,-273,-.48,123,.49],
 ['东南蓝道',677,222,.58,119,.54],
 ['南岸栈桥',211,338,-1.77,100,.44],
 ['西岸红道',-699,-214,-2.82,109,.45],
 ['古城前折桥',-219,-525,-1.42,142,.43],
 ['老城小区',266,195,-1.57,92,.72],
 ['城西小区',-878,-153,-1.50,127,.85],
 ['城南小区',425,714,-1.62,123,.69]
].map(([title,x,z,yaw,d,tilt],i)=>{
 if(i>=7){
  // Choose a place inside the courtyard even when the road geometry changes.
  const mids=estateRoads.flatMap(({p})=>p.slice(1).map(([u,v],k)=>[(p[k][0]+u)/2,(p[k][1]+v)/2]))
  const score=([a,b])=>hypot(a-x,b-z)
  const target=mids.sort((a,b)=>score(a)-score(b)).find(([a,b])=>nearest(a,b).road.kind==='estate')
  if(target){x=target[0];z=target[1]}
 }
 const q=nearest(x,z)
 return [title,q.x,q.z,q.a,[x,z,yaw,d,tilt,i<7?2:6]]
})
const parkOffsets=[
 [199,-689],[549,-522],[745,-280],[722,318],[205,436],
 [-645,-349],[-310,-632],[214,100],[-877,-45],[384,605]
]
const sat=new Image();sat.src=satellite
const length=p=>p.reduce((l,[x,z],i)=>l+(i?hypot(x-p[i-1][0],z-p[i-1][1]):0),0)
const dist=m=>m>999?(m/1000).toFixed(2)+' km':Math.round(m)+' m'
const line=(g,p,c,w,dash=[])=>{if(!p?.length)return;g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.strokeStyle=c;g.lineWidth=w;g.setLineDash(dash);g.stroke();g.setLineDash([])}
function fill(g,p,c){
 g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill()
}
function dot(g,x,z,r,c){g.beginPath();g.arc(x,z,r,0,2*PI);g.fillStyle=c;g.fill()}
function label(g,s,x,z,sz=24,color='#d9e9e8',dir=0){
 g.save();g.translate(x,z);g.rotate(dir);g.textAlign='center';g.textBaseline='middle';g.font='600 '+sz+'px "PingFang SC","Microsoft YaHei",Arial,sans-serif';g.strokeStyle='#10252dce';g.lineWidth=sz*.23;g.strokeText(s,0,0);g.fillStyle=color;g.fillText(s,0,0);g.restore()
}
function cursor(g,x,z,a,k){
 g.save();g.translate(x,z);g.rotate(a);g.scale(k,k)
 dot(g,0,0,24,'#ffd46b32')
 let p=[[20,0],[-13,13],[-8,0],[-13,-13],[20,0]];line(g,p,'#0b2e3b',6);fill(g,p,'#ffe17b');line(g,p,'#fff7cc',1.5)
 g.restore()
}

function showWalks(g,image=false,accent=false){
 const shades=['#ef8b78','#61c7ff','#d5dbc6','#ebc187','#a7b7ad']
 for(const [kind,p,w] of parks.paths){
  const width=accent?(kind===2||kind===4?3.5:7):max(w,kind===2?2.3:3.8)
  if(accent||image)line(g,p,'#092f4288',width+2)
  line(g,p,shades[kind]??shades[2],width)
 }
}
function ground(g,image){
 g.lineCap='round';g.lineJoin='round'
 g.fillStyle='#122e38';g.fillRect(-3000,-2000,6000,5000)
 if(image){
  g.drawImage(sat,-3000,-2000,6000,5000);g.fillStyle='#102a3170';g.fillRect(-3000,-2000,6000,5000)
 }else{
  fill(g,district.bounds,'#1e4047')
  for(const water of district.creek)fill(g,water,'#176781')
  for(const [p,h,type] of district.bld)fill(g,p,type==='pavilion'?'#d5a776':h>8?'#506d75':'#345661')
  fill(g,data.river,'#176781')
  for(let p of data.islets)fill(g,p,'#26545a')
  fill(g,data.land,'#19343e');fill(g,data.pond,'#176781')
  line(g,[...data.land,data.land[0]],'#739896',2)
  for(const [group,color] of [[parks.courts,'#697c7f'],[parks.plazas,'#697c7f'],[parks.paved,'#40585e'],[parks.lawn,'#427a5d']])for(const rings of group){
   g.beginPath()
   for(const path of rings){
    path.forEach(([x,z],i)=>i?g.lineTo(x,z):g.moveTo(x,z))
    g.closePath()
   }
   g.fillStyle=color;g.fill('evenodd')
  }
  fill(g,district.field,'#7fb16f')
  line(g,[...district.field,district.field[0]],'#d5ebc9',1.5)
  for(let [,p,h] of data.bld)fill(g,p,h>8?'#496770':'#32505b')
  fill(g,data.mall,'#58777c')
  for(let [x,z,w,d] of data.towers)g.fillStyle='#58777c',g.fillRect(x-w/2,z-d/2,w,d)
  for(let r of roads)line(g,r.p,'#112831',r.w+4)
 }
 for(const path of fences.city)line(g,path,image?'#f9fffcb0':'#6f9b9d',2.5)
 showWalks(g,image)
 g.beginPath()
 for(const [x,z,u,v] of compounds.walls){g.moveTo(x,z);g.lineTo(u,v)}
 g.lineWidth=1.65;g.strokeStyle=image?'#ffe4ad96':'#c3aa83';g.stroke()
 for(let r of roads){
  if(r.kind==='estate')continue
  line(g,r.p,image?'#ffffffb5':r.w>15?'#bed4d5':r.kind==='river'?'#a5c8c9':'#71979e',image?3:r.w*.92,r.kind==='extra'?[7,5]:[])
 }
}
// Use a separate overlay for the small streets, so their width and gate
// markers remain legible at city, neighbourhood and driving scales.
function showCourts(g,k,focus=false,mini=null){
 const close=(x,z,pad)=>!mini||Math.abs(x-mini.x)<pad&&Math.abs(z-mini.z)<pad
 g.beginPath()
 for(const {p} of estateRoads){
  if(mini&&!p.some(([x,z])=>close(x,z,375)))continue
  g.moveTo(...p[0])
  for(let i=1;i<p.length;i++)g.lineTo(...p[i])
 }
 g.strokeStyle='#092e35d9';g.lineWidth=k*5.3;g.stroke()
 g.strokeStyle=focus?'#75ffe0':'#60dcc1';g.lineWidth=k*3.45
 g.setLineDash([k*7,k*5]);g.stroke();g.setLineDash([])
 for(const [i,[x,z,a]] of compounds.gates.entries()){
  if(!close(x,z,216))continue
  g.save();g.translate(x,z);g.rotate(a);g.scale(k,k)
  const p=[[5.8,0],[-4,-4.8],[-2.5,0],[-4,4.8],[5.8,0]]
  line(g,p,'#0b3037',3.4);fill(g,p,entryColor(compounds.marked?.[i]))
  g.restore()
 }
}
function guide(g,path,w=10){
 if(!path?.length)return
 line(g,path,'#2a2a26cc',w+5);line(g,path,'#ffc842',w)
 let [x,z]=path.at(-1);dot(g,x,z,15,'#12303b');dot(g,x,z,10,'#ffcb53')
}
const storeLabels=[[48,34],[-99,14],[112,-15],[4,-44],[-116,-50],[103,0],[114,1],[104,-48],[117,9],[-94,14],[-84,-19]]
// Label centres and marker anchors, in the same metre grid as the map.
// At narrow junctions the markers follow the building rather than sharing
// a marker with a second destination on the same carriageway.
const innerLabels=[
 [-317,-360],[-50,43],[106,99,48,46],[-144,109],[141,-160],[220,224],[-24,-378],[588,8],[24,400],[-618,-5],
 [-418,-230,-364,-277],[-258,190,-225,129],[-156,-66,-56,-39]
]
const wideLabels=[
 [-336,-464,-178,-596],[116,-510,-78,-556],[169,-956],[-1291,-21],[54,685],[1096,131],
 [-712,409],[-362,-800],[728,-702],[-1010,736],[-1037,-603],[427,687],[-344,-940,...district.gate.slice(0,2)],[-910,-196,...district.gateWest.slice(0,2)]
]
const oldStreets=[['人 民 西 路',-235,20,0],['人 民 中 路',101,24,0],['人 民 东 路',302,28,0],['芒 砀 北 路',-39,-161,-1.6],['芒 砀 南 路',-19,198,-1.61],['北河东路',227,-276,0],['南河西路',-244,286,0],['南河东路',284,291,0],['东河北路',440,-139,1.51],['西河北路',-483,-136,-1.58],['育新南街',-359,94,-1.62],['民主西街',-230,167,0],['劳动街',284,-155,-1.61],['治安街',171,-213,0]]
const bridgeLabels=[['北关桥',-24,-330,-122,-335],['东关桥',496,10,599,14],['南关桥',14,344,103,348],['西关桥',-530,0,-640,-6]]
const onOuter=(x,z)=>x< -551||x>521||z< -354||z>366
function number(g,x,z,i,k,on,kind){
 if(kind&&on)dot(g,x,z,19*k,'#fff')
 dot(g,x,z,16*k,on&&!kind?'#ffe199':'#132c36')
 dot(g,x,z,13*k,kind||(on?'#ffd466':'#8de2d9'))
 g.font='bold '+(i>=99?13:17)*k+'px Arial';g.fillStyle='#143540';g.textAlign='center';g.textBaseline='middle';g.fillText(i+1,x,z+.75*k)
}
// Spawn on the walk itself, oriented along it. Cars remain on the nearest
// drivable street. Keep in sync with the path centre lines in parks.py.
const trailStarts=[
 [187.05,-569.08,.23],[447.43,-405.14,1.57],[549.25,-271.63,1.484],
 [676.69,221.83,2.061],[210.75,338.89,.271],[-701.03,-214.73,-1.225],
 [-217.21,-519.13,-.297]
]
export function mapUI(s,jump,close,msg,orbit,setFree,walk){
 // Parked cars have already registered their actual collision geometry.
 const unavailable=new Set()
 const courts=compounds.stops.map(([name,k,cx,cz,d])=>{
  const gate=compounds.gates[k],spot=entranceApproach(gate)
  const p=[name,...(spot||gate.slice(0,3)),[cx,cz,gate[2],d,1.02,4]]
  if(!spot)unavailable.add(p)
  return p
 })
 const big=$('bigmap'),little=$('mini').getContext('2d'),ctx=big.getContext('2d')
 let sightDest=null,selected=pts[1],satelliteView=false,current=null,track=null,page=0,targets=[]
 const lists=[pts,outer,venues,greenStops,courts],panels=['points','districtPoints','venues','parkPoints','compoundPoints'],tabs=['placesTab','districtTab','storeTab','parkTab','compoundTab']
 const saved=[pts[1],outer[0],venues[0],greenStops[0],courts[0]]
 // Single cached city texture. A 315 m margin keeps the rotated mini-map
 // inside the canvas at all four edges. The full atlas and local view share it.
 const base=document.createElement('canvas'),biasX=1860,biasZ=1530
 base.width=3390;base.height=2860
 const bg=base.getContext('2d',{alpha:false});bg.translate(biasX,biasZ);ground(bg,false)
 const east=new Image();east.src=eastTile
 let site=schools[0],chosen=site.spots[0],focusHome=false
 const schoolStops=schools.map(s=>[s.name+(s.gate||'南门'),...(s.key==='new'?schoolArrival:s.street.drive)])
 const journey=schoolPath(),west=schoolPath(true),plaza=schoolPath('square')
 const mapTiles=new Map()
 function districtMap(g,area,image){
  const {bounds,street,plan}=area
  g.lineCap='round';g.lineJoin='round'
  if(!image){
   if(!area.inTown)fill(g,bounds,area.key==='new'?'#244a46':'#204149')
   for(const [p] of street.buildings)fill(g,p,'#40616a')
   if(!area.inTown)fill(g,plan.boundary,'#2f5356')
   for(const [p,c] of plan.fields)fill(g,p,c)
   for(const [p,h] of plan.buildings){
    fill(g,p.map(([x,z])=>[x+h*.15,z-h*.21]),'#183840')
    fill(g,p,h>25?'#e8c38b':h>13?'#96b5b8':'#638892')
   }
   for(const [,x,z] of area.trees)dot(g,x,z,2.35,'#599162')
  }
  for(const r of street.roads)line(g,r.p,image?'#e3fcff79':'#b6cbcb',image?1.5:r.w*.84)
  line(g,[...plan.boundary,plan.boundary[0]],'#a2e6c4',1.24)
  for(const path of fences[area.key]||[])line(g,path,'#6d999b',1.61)
 }
 function tileFor(area){
  if(!mapTiles.has(area)){
   const [[l,t],,[r,b]]=area.bounds,canvas=document.createElement('canvas')
   canvas.width=r-l;canvas.height=b-t
   const g=canvas.getContext('2d')
   g.translate(-l,-t);districtMap(g,area,false)
   mapTiles.set(area,[canvas,l,t])
  }
  return mapTiles.get(area)
 }
 function chooseSite(item,spot=item.spots[0]){
  site=item;chosen=spot;focusHome=false
  $('schoolPoints').replaceChildren(...site.spots.map((pt,i)=>{
   const b=document.createElement('button'),n=document.createElement('i')
   n.textContent=String(i+1).padStart(2,'0');b.append(n,pt.name)
   b.onclick=()=>{chosen=pt;focusHome=false;draw()};return b
  }))
 }
 for(const item of schools){
  const b=document.createElement('button')
  b.textContent=item.name
  b.onclick=()=>{chooseSite(item);draw()};$('campuses').append(b)
 }
 if(cityWide)for(const index of [0,6,7]){
  const b=document.createElement('button')
  b.dataset.place=index;b.textContent=index===6?'文化街':scenes[index][0]
  b.title='查看'+scenes[index][0]
  b.onclick=()=>{close();s.focusLandmark(index)}
  $('campuses').append(b)
 }
 chooseSite(site)
 function drawLinks(g,image){
  for(const p of guardrails)line(g,p,'#6d999b',2)
  for(const r of schoolLinks)line(g,r.p,image?'#e6faffcf':'#b6cbcb',r.w)
 }
 // The same view extent is used for both schools, town and connecting roads.
 // Choosing a spot changes the destination and never replaces the map.
 function worldMap(){
  const g=ctx,[cx,cz,scale]=view(),compact=big.clientWidth<525
  const image=satelliteView&&sat.naturalWidth&&east.naturalWidth
  g.setTransform(1,0,0,1,0,0);g.fillStyle='#122e38';g.fillRect(0,0,1800,1440)
  g.translate(900,720);g.scale(scale,scale);g.translate(-cx,-cz)
  if(image){
   ground(g,true)
   g.drawImage(east,2000,-2800,6000,4600)
   g.fillStyle='#102a3170';g.fillRect(2000,-2800,6000,4600)
  }else g.drawImage(base,-biasX,-biasZ)
  for(const item of schools)districtMap(g,item,image)
  for(const item of landscapes)districtMap(g,item,false)
  drawLinks(g,image)
  const stop=schoolStops[schools.indexOf(site)],path=pathTo(stop)
  const destination=current&&current===sightDest?current:null
  const shown=destination?pathTo(destination):focusHome?pathTo(pts[1]):path
  line(g,west,'#86e3ce',22)
  line(g,plaza,'#86e3ce',19)
  line(g,journey,'#0a2027',39)
  line(g,journey,'#86e3ce',22)
  guide(g,shown,compact?30:18)
  targets=[]
  const stops=[['隅子口',0,0],...schools.map(o=>[o.name,...o.street.drive])]
  const font=compact?168:109
  for(const [i,[name,x,z]] of stops.entries()){
   const item=schools[i-1],color=(focusHome?!item:item===site)?'#ffd668':'#baf3e4'
   dot(g,x,z,68,'#12303b');dot(g,x,z,42,color)
   const [dx,dz]=!item?[2.64,1.74]:({first:[2.2,1.7],fourth:[1.3,-1.6],fifth:[-1.8,-1.35],experimental:[-1.7,-1.4],westPrimary:[1.06,2.75],sixth:[1.6,1.31],gucheng:[.12,-1.6],fuxiao:[2.8,-.91],third:[-.8,-1.33]})[item?.key]||[0,1.8]
   if(dx)line(g,[[x,z],[x+dx*font,z+dz*font*.76]],color,9)
   label(g,name,x+font*dx,z+font*dz,font,color)
   targets.push([item||'city',x,z,x+font*dx,z+font*dz,197])
  }
  for(const i of [0,6,7]){
   const [name,[x,z]]=scenes[i]
   dot(g,x,z,55,'#112e39');dot(g,x,z,32,'#ace1db')
   const u=x+font*(i===6?-.66:i===7?.71:0),v=z+font*(i===6?1.94:i===7?-1.44:-1.1)
   if(i)line(g,[[x,z],[u,v]],'#afeede',9)
   label(g,i===6?'文化街':name,u,v,font*.92,'#afeede')
   targets.push([i,x,z,u,v,185])
  }
  // The south station lies beyond the default frame. Keep an active
  // marker on its approach road while retaining readable school labels.
  const [sx,sz]=schoolLinks[5].p.find(([,z])=>z>1790)
  dot(g,sx,sz,54,'#122e38');dot(g,sx,sz,35,'#ace1db')
  label(g,'↙ 砀山南站',sx+font*2.95,sz+font*.32,font*.92,'#ace1db')
  targets.push([4,sx,sz,sx+font*2.95,sz,200])
  const labelSize=compact?123:78
  label(g,'人民东路',802,-98,labelSize,'#ffecbb',.15)
  label(g,'连接路',2720,-249,labelSize,'#ffecbb',-.596)
  label(g,'陇海路',3360,-1094,labelSize,'#ffecbb',-1.376)
  cursor(g,s.x,s.z,s.a,compact?4.41:3.05)
  g.setTransform(1,0,0,1,0,0)
  label(g,'N',1670,120,43);fill(g,[[1670,148],[1649,208],[1670,198],[1691,208]],'#e0f4f0')
  line(g,[[86,1240],[86,1254],[86+scale*1000,1254],[86+scale*1000,1240]],'#c9edef',4)
  label(g,'1 km',86+scale*500,1202,compact?50:34)
  $('atlasName').textContent='砀山全城'
  $('mapIntro').textContent='点学校查看路线，点广场或街市进入场景。连接路与部分校址为推绘。'
  $('stationInfo').textContent=(destination?destination[0]:focusHome?'返回隅子口':site.address)+'　·　路线约 '+dist(length(shown))
  $('homeGuide').classList.toggle('focused',focusHome)
  $('drive').textContent='直达'+(site.gate||'南门')
  $('schoolGuide').textContent='导航去'+site.name
  $('schoolGuide').disabled=!path.length
  $('schoolChoice').textContent=chosen.name+'　·　'+(['fifth','gucheng','fuxiao','third'].includes(site.key)?'校址与外观推绘':site.key==='experimental'?'北门参考实景，细节推绘':site.second||site.extension?'楼栋与校门推绘':chosen.name.endsWith('书店')?'历史店名，铺位推绘':'外观参照实景，细节推绘')
  $('cancelRoute').hidden=!current
  Array.from($('campuses').children).forEach((b,i)=>b.setAttribute('aria-pressed',schools[i]===site))
  Array.from($('schoolPoints').children).forEach((b,i)=>b.classList.toggle('selected',site.spots[i]===chosen))
 }
 function visit(kind){
  if(kind==='city'||kind==='drive'||kind==='foot'){cancel();setFree(false)}
  if(kind==='city'){jump(-40,-.5,.008);close();msg('已回到隅子口');return}
  const [x,z,a]=site.street.drive
  if(kind==='drive'||kind==='foot'){jump(x,z,a);Object.assign(s,{x,z,a,cam:a})}
  if(kind==='foot'){
   walk();const [x,z,a]=chosen.walk;Object.assign(s,{x,z,a,cam:a,pitch:site.second&&chosen.name.includes('门')?.165:.016})
  }else if(kind!=='drive'){
   setFree(true)
   let [u,v,ang,d,t,h]=kind==='fly'?site.overview:chosen.view
   if(innerWidth<innerHeight){
    d=kind!=='fly'&&chosen.portraitDistance?chosen.portraitDistance:d*(kind==='fly'?1.88:chosen.name.includes('门')?1.93:chosen.name.endsWith('书店')?1.31:1.38)
   }
   orbit.focus(u,v,ang,d,t,h)
  }
  close();msg(site.name+' · '+(kind==='drive'?(site.gate||'南门')+'外 · 下车进校':kind==='fly'?'校园全景':chosen.name))
 }
 for(const id of ['drive','foot','fly','visit'])$(id).onclick=()=>visit(id)
 $('where').onclick=()=>{close();$('alumni').click()};$('toCity').onclick=()=>visit('city')
 east.onload=()=>{if(page===5&&!$('mapPanel').hidden)draw()}
 const pathTo=p=>route(s.x,s.z,p[1],p[2])
 function view(){
  if(page===5)return [1240,-348,.232]
  if(page===1||page===4)return [-156,-123,.536]
  if(page===3)return [-58,53,.842]
  return [0,0,page===2?(s.touch?2.04:1.73):1.23]
 }
 function draw(){
  if(page===5)return worldMap()
  const g=ctx,[cx,cz,scale]=view(),wide=page===1,stores=page===2,park=page===3,court=page===4,compact=big.clientWidth<520
  const pointScale=park?(compact?2.24:1.64):wide||court?(compact?3.16:2.48):(compact?1.17:1)
  const image=satelliteView&&sat.naturalWidth>0
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,big.width,big.height)
  g.translate(900,720);g.scale(scale,scale);g.translate(-cx,-cz)
  if(image)ground(g,true)
  else{
   g.fillStyle='#122e38';g.fillRect(-3000,-2000,6000,5000)
   g.drawImage(base,-biasX,-biasZ)
  }
  if(wide||court){districtMap(g,schools[1],image);drawLinks(g,image)}
  showCourts(g,(compact?1.96:1.32)/scale,court)
  if(park)showWalks(g,image,true)
  let path=pathTo(selected)
  if(!s.free)guide(g,path,wide||court?19:10)
  const observer=s.free?s.orbit:s
  const {x:ox,z:oz}=observer
  targets=[]
  if(wide){
   if(!image){
    label(g,'环 城 河',-292,367,40,'#9bdfef')
    label(g,'隅子口',6,72,43,'#f7fae7')
    label(g,'人民路',246,46,34,'#c1ddd9')
    label(g,'利民河',240,-723,36,'#a6e1f3',.38)
   }
   for(const [i,[title,x,z,u,v]] of bridgeLabels.entries()){
    dot(g,x,z,13,'#123443');dot(g,x,z,8,'#fff6d3')
    const bridge=pts[i+6]
    label(g,title,u,v,compact?50:37,selected===bridge?'#ffe694':'#fff6d3')
    targets.push([bridge,x,z,u,v,compact?50:37])
   }
  }else if(park){
   if(!image){
    label(g,'环 城 河',-305,-395,compact?44:32,'#8bd8ea')
    label(g,'隅子口',0,-65,compact?44:30,'#e5f1e9')
   }
   if(greenStops.includes(selected)){
    const [,x,z,,[mx,mz]]=selected
    line(g,[[mx,mz],[x,z]],'#ffdf84',4,[7,5])
    dot(g,x,z,10,'#123443');dot(g,x,z,6,'#ffdc70')
   }
  }else if(!image&&!stores&&!court){
   if(!compact)for(const [text,x,z,r] of oldStreets)label(g,text,x,z,18,'#c8dcde',r)
   label(g,'居然之家',90,-64,compact?28:20,'#b9d4d9')
   for(const [x,z] of [[-260,-416],[236,409],[588,-142]])label(g,'环 城 河',x,z,27,'#89d0df',x>500?1.4:0)
  }
  const markers=court?courtLabels(pointScale):null
  for(const [i,p] of lists[page].entries()){
   const [title,x,z]=p,on=p===selected
   if(court){
    const [m,n]=compounds.gates[compounds.stops[i][1]]
    const [u,v]=markers[i],tint=entryColor(hasGate(i))
    if(u!==m||v!==n){
     line(g,[[u,v],[m,n]],'#132c36',3*pointScale)
     line(g,[[u,v],[m,n]],tint,1.4*pointScale)
     dot(g,m,n,2.4*pointScale,tint)
    }
    number(g,u,v,i,pointScale,on,tint)
    targets.push([p,u,v,u,v,16*pointScale])
   }else if(park){
    const [u,v]=parkOffsets[i],[m,n]=p[4],size=compact?54:35
    line(g,[[m,n],[u,v]],on?'#ffd466c9':'#cbffea9c',3)
    number(g,m,n,i,pointScale,on)
    label(g,title,u,v,size,on?'#ffe694':i<7?'#fff':'#eae2c7')
    targets.push([p,m,n,u,v,size])
   }else if(stores){
    const [dx,dz]=storeLabels[i],col=on?'#ffe079':'#c1fff3'
    line(g,[[x,z],[x+dx,z+dz]],'#071a23',5);line(g,[[x,z],[x+dx,z+dz]],col,2)
    dot(g,x,z,on?17:12,'#0c2432');dot(g,x,z,on?12:8,col)
    label(g,title,x+dx,z+dz,on?26:23,col)
    targets.push([p,x,z,x+dx,z+dz,23])
   }else{
    const q=nearest(x,z),[u,v,m=q.x,n=q.z]=(wide?wideLabels:innerLabels)[i]
    const size=wide?(compact?72:47):compact?34:24
    if(wide||i>9||i===2)line(g,[[m,n],[u,v]],on?'#ffd466b0':'#bdece696',wide?3:1.8)
    number(g,m,n,i,pointScale,on)
    label(g,title,u,v,size,on?'#ffe694':'#fff')
    targets.push([p,m,n,u,v,size])
   }
  }
  if(court){
   // Only label the chosen stop. Nearby numbered openings stay tappable.
   const i=courts.indexOf(selected),[m,n]=markers[i]
   const size=compact?64:44,limit=764/scale-size*selected[0].length/2
   const u=cx+max(-limit,min(limit,m-cx)),v=n+(n<cz-740?1:-1)*size*1.65
   const tint=entryColor(hasGate(i))
   label(g,selected[0],u,v,size,tint)
   number(g,m,n,i,pointScale,true,tint)
  }
  if(!stores||!s.free){
   const yaw=s.free?observer.yaw:s.a
   // A shared location should keep both its number and a directional cue.
   const overlap=targets.some(([,x,z])=>hypot(x-ox,z-oz)<21*pointScale)
   if(overlap){
    g.save();g.translate(ox,oz);g.rotate(yaw);g.scale(pointScale,pointScale)
    const tip=[[32,0],[16,-10],[20,0],[16,10],[32,0]]
    line(g,tip,'#112a37',4);fill(g,tip,'#ffda72');g.restore()
   }else cursor(g,ox,oz,yaw,pointScale*1.12)
  }
  if(!lists[page].includes(selected)){
   const [,x,z]=selected
   dot(g,x,z,15*pointScale,'#092632');dot(g,x,z,10*pointScale,'#fbd573')
  }
  if(!stores){
   const north=compact?340:-565
   label(g,'N',cx+808/scale,cz+north/scale,compact?44/scale:31/scale)
   fill(g,[[808,22],[791,72],[808,62],[825,72]].map(([x,z])=>[cx+x/scale,cz+(z+north)/scale]),'#fbfcf7')
   const bar=wide||court?250:100,bx=cx-808/scale,bz=cz+(wide?560:529)/scale
   line(g,[[bx,bz-11],[bx,bz],[bx+bar,bz],[bx+bar,bz-11]],'#ddeff4',3.6/scale)
   label(g,bar+' m',bx+bar/2,bz-30/scale,(compact?38:25)/scale)
  }
  
  $('selected').textContent=selected[0];$('routeL').textContent=s.free?'自由模式':'路线约 '+dist(length(path))
  $('go').textContent=s.free?'驾车导航':'导航'
  $('teleport').disabled=court&&unavailable.has(selected)
  $('teleport').textContent=court?'开到入口':stores?'查看近景':s.free?'查看这里':'直接前往'
  $('overlook').hidden=!court
  $('venueInfo').textContent=stores?selected[4]:''
  if(park&&s.free)$('routeL').textContent=greenStops.indexOf(selected)>=7?'院内支路':'导航至邻近车道'
  if(court){
   const i=courts.indexOf(selected)
   $('selected').style.color=entryColor(hasGate(i))
   $('routeL').textContent=gateKind(i)+(s.free?'':' · '+dist(length(path)))
   if(unavailable.has(selected))$('routeL').textContent='仅供俯瞰'
  }else $('selected').style.color=''
  if(stores)$('routeL').textContent='位置与外观为示意'
  if(!path.length)$('routeL').textContent='当前无可用路线'
  $('go').disabled=!path.length||unavailable.has(selected)
  $('mapIntro').textContent=court?'选编号可开到入口或俯瞰院落。黄色为地图门标，青色为道路接入口。':park?'前七处可看河岸，后三处为小区内部道路。驾驶时停在附近车道。':wide?'北关、西关牌楼均可驾车穿过。青色虚线为院内道路，黄箭头标门，青箭头标接入口。':stores?'按高德等地址资料布置，门面和朝向为估计。':s.free?'点选地点，自由查看周围街景。':'点选地图上的道路，或选择下方地点。'
  const hasTrail=park&&!!trailStarts[greenStops.indexOf(selected)]
  $('stroll').hidden=!hasTrail
  $('tour').hidden=hasTrail||court
  $('cancelRoute').hidden=!current
  const list=$(panels[page])
  Array.from(list.children).forEach((el,i)=>el.classList.toggle('selected',lists[page][i]===selected))
  if(list.scrollHeight>list.clientHeight){
   const button=list.querySelector('.selected')
   if(button){
    const row=button.getBoundingClientRect(),bounds=list.getBoundingClientRect()
    if(row.top<bounds.top)list.scrollTop+=row.top-bounds.top
    if(row.bottom>bounds.bottom)list.scrollTop+=row.bottom-bounds.bottom
   }
  }
 }
 new ResizeObserver(()=>{if(!$('mapPanel').hidden)draw()}).observe(big)
 sat.addEventListener('load',()=>{if(satelliteView&&!$('mapPanel').hidden)draw()})
 function category(id){
  page=id
  tabs.forEach((tab,i)=>{
   $(tab).setAttribute('aria-pressed',String(i===page))
   $(panels[i]).hidden=i!==page
  })
  $('venueInfo').hidden=page!==2
  $('parkKey').hidden=page!==3
  $('compoundKey').hidden=page!==4
  $('stationPanel').hidden=page!==5
  $('worldTab').setAttribute('aria-pressed',String(page===5))
  $('mapPanel').classList.toggle('wholeCity',page===5)
  if(page===5)return
  selected=saved[page]
  $('atlasName').textContent=page===4?'院落入口':page===3?'环城公园':page===1?'砀山主城':'砀山环城河'
 }
 function choose(p){
  $('stationPanel').hidden=page!==5
  $('worldTab').setAttribute('aria-pressed',String(page===5))
  $('mapPanel').classList.toggle('wholeCity',page===5)
  if(page===5)return
  selected=saved[page]=p;draw()
 }
 tabs.forEach((id,j)=>{
  $(id).onclick=()=>{category(j);draw()}
  lists[j].forEach((p,i)=>{
   const el=document.createElement('button')
   const index=document.createElement('i')
   index.textContent=String(i+1).padStart(2,'0');el.append(index,p[0])
   if(j===4){
    el.dataset.gate=String(hasGate(i))
    el.title=p[0]+' · '+gateKind(i)
    el.setAttribute('aria-label',(i+1)+' '+el.title)
   }
   el.onclick=()=>choose(p)
   $(panels[j]).append(el)
  })
 })
 $('worldTab').onclick=()=>{category(5);draw()}
 $('storeTab').textContent='实地商户'
 big.onclick=e=>{
  let r=big.getBoundingClientRect(),[cx,cz,scale]=view()
  let x=cx+((e.clientX-r.left)/r.width*1800-900)/scale,z=cz+((e.clientY-r.top)/r.height*1440-720)/scale
  if(page===5){
   const score=([,m,n,u,v])=>min(hypot(m-x,n-z),hypot(u-x,v-z))
   const t=targets.filter(([,m,n,u,v,h])=>hypot(m-x,n-z)<h*1.45||Math.abs(u-x)<370&&Math.abs(v-z)<150).sort((a,b)=>score(a)-score(b))[0]?.[0]
   if(typeof t==='number'){close();s.focusLandmark?.(t);return}
   if(!t)return
   if(t==='city'){focusHome=true;draw();return}
   chooseSite(t)
   draw();return
  }
  // Both the marker and the label are touch targets. Choose the nearest
  // centre if their hit areas overlap in a dense group.
  let target=null,best=Infinity
  for(const [p,m,n,u,v,h] of targets){
   const d=hypot(m-x,n-z),l=hypot(x-u,z-v)
   const labelHit=page!==4&&Math.abs(x-u)<h*(p[0].length+.6)/2&&Math.abs(z-v)<h
   if((d<h*(page===4?2.05:1.27)||labelHit)&&min(l,d)<best){best=min(l,d);target=p}
  }
  if(target){choose(target);return}
  if(page===4)return
  if(page===2)category(0)
  const q=nearest(x,z);choose([q.road.name,q.x,q.z,q.a])
 }
 function layer(v){
  satelliteView=v;$('sat').classList.toggle('chosen',v);$('basic').classList.toggle('chosen',!v)
  $('source').textContent=v?'历史影像 · Sentinel-2B  ·  2026-11-29  ·  10 米  ·  Contains modified Copernicus Sentinel data 2026':'© OpenStreetMap contributors · Overture Maps Foundation   /   青色虚线为院内道路'
  draw()
 }
 $('basic').onclick=()=>layer(false);$('sat').onclick=()=>layer(true)
 function cancel(){current=track=null;$('nav').hidden=true}
 s.sightGuide=dest=>{sightDest=dest;navigate(dest)}
 function navigate(dest){
  s.goAshore?.()
  if(s.free||page===2||page===4)setFree(false,page===5)
  s.sight=null;s.cruise=null;current=dest;close();msg('已开启导航 · '+current[0])
 }
 $('go').onclick=()=>navigate(selected)
 $('schoolGuide').onclick=()=>navigate(schoolStops[schools.indexOf(site)])
 $('homeGuide').onclick=()=>navigate(pts[1])
 $('stroll').onclick=()=>{
  const start=trailStarts[greenStops.indexOf(selected)]
  if(!start)return
  cancel();setFree(false);jump(selected[1],selected[2],selected[3]);walk()
  const [x,z,a]=start
  Object.assign(s,{x,z,a,cam:a,pitch:-.055})
  close();msg(selected[0]+(s.touch?' · 滑动环视，点「返回车内」上车':' · WASD 步行，F 上车'))
 }
 $('overlook').onclick=()=>{
  const [x,z,yaw,d,tilt,h]=selected[4]
  setFree(true);orbit.focus(x,z,yaw,d*(innerHeight>innerWidth?1.48:1),tilt,h)
  close();msg(selected[0]+' · 俯瞰院落')
 }
 $('teleport').onclick=()=>{
  if(page===4||selected===west&&!s.free){
   const [title,x,z,a]=selected
   cancel();setFree(false);jump(x,z,a)
   // Only these pre-checked approaches use the exact centre of the road.
   s.x=x;s.z=z
   close();msg(title+(page===4?' · '+gateKind(courts.indexOf(selected)):s.touch?' · 按住前进':' · 按 W 前进'))
   return
  }
  if(page===2){
   setFree(true);seeVenue(selected,orbit)
  }else if(s.free){
   if(selected[0]==='万达广场')orbit.mall()
   else if(selected[0]==='隅子口')orbit.focus(30,7,.16,Math.max(135,Math.min(232,116*innerHeight/innerWidth)),.42,3)
   else if(selected[4]){
    let [x,z,yaw,d,tilt,h]=selected[4]
    const portrait=innerHeight>innerWidth
    if(portrait){
     // On narrow screens move relative to the façade to clear trees and
     // opposite roofs. A simple increase in distance can put the camera inside one.
     if(page===3)d*=1.42
     else if(selected[0]==='北关牌楼'||selected===west)d=52
     else if(selected[0]==='实验小学')[x,z,yaw,d,tilt,h]=[-347.56,-294,1.28,17,.117,3.4]
     else if(selected[0]==='香港商城')d=19
     else if(selected[0]==='梨王阁'){yaw=-1.942;d=84}
     else if(selected[0]==='砀山古城')[x,z,yaw,d,tilt,h]=[-118,-598,-1.43,300,.52,4]
     else d*=min(1.85,innerHeight/innerWidth)
    }
    orbit.focus(x,z,yaw,d,tilt,h)
   }else orbit.focus(selected[1],selected[2],selected[3],page===1?143:79,.64)
  }else{cancel();jump(selected[1],selected[2],selected[3])}
  close();msg(page===2?selected[0]+' · 近似还原':selected[0])
 }
 $('cancel').onclick=()=>{cancel();msg('导航已结束')}
 $('cancelRoute').onclick=()=>{cancel();draw()}
 let last=-100
 function update(t){
  if(s.free){$('nav').hidden=true;return}
  if(current){
   track=pathTo(current)
   const m=length(track),p=nearest(s.x,s.z)
   if(track.length&&m<(courts.includes(current)?4:13)&&p.d<(current===sightDest?19:15)){msg('已到达 · '+current[0]);cancel()}
   else{
    $('dest').textContent=current[0];$('nav').hidden=false
    $('remain').textContent='剩余 '+dist(m)
    const [x,z]=track.find(([x,z])=>hypot(x-s.x,z-s.z)>18)||track.at(-1)||current.slice(1)
    $('turn').style.transform='rotate('+(atan2(z-s.z,x-s.x)-s.a)+'rad)'
   }
  }
  if(t-last<.04)return
  last=t
  let g=little
  g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,420,420)
  g.translate(210,210);g.lineJoin=g.lineCap='round'
  let a=s.a+PI/2
  g.save();g.rotate(-a);g.scale(1.06,1.06);g.translate(-s.x,-s.z)
  // Only submit a small tile to the compositor, including rotated corners.
  g.fillStyle='#122e38';g.fillRect(s.x-282,s.z-282,564,564)
  g.drawImage(base,s.x+biasX-282,s.z+biasZ-282,564,564,s.x-282,s.z-282,564,564)
  // Composite visible pieces in city metres, even when the player is in a gap.
  if(s.x>640||s.x< -980||s.z>760){
   for(const area of [...schools,...landscapes]){
    if(area.inTown)continue
    const [[l,t],,[r,b]]=area.bounds
    if(s.x+282<l||s.x-282>r||s.z+282<t||s.z-282>b)continue
    const [tile,u,v]=tileFor(area)
    g.drawImage(tile,s.x-u-282,s.z-v-282,564,564,s.x-282,s.z-282,564,564)
   }
   drawLinks(g,false)
  }
  showCourts(g,s.touch?2.25:1.82,false,s)
  if(['speedboat','launch'].includes(s.transport))line(g,[...riverCourse.course,riverCourse.course[0]],'#ffe399',3,[7,5])
  guide(g,s.cruise?.school?(s.cruise.second==='square'?plaza:s.cruise.second?west:journey):track,9)
  if(s.walk)dot(g,s.park.x,s.park.z,7,'#e8ecf4')
  g.restore()
  let dir=-a-PI/2
  g.beginPath();g.arc(0,0,195,0,2*PI);g.lineWidth=1.5;g.strokeStyle='#e5ffff55';g.stroke()
  dot(g,175*cos(dir),175*sin(dir),23,'#13313c')
  label(g,'N',175*cos(dir),175*sin(dir)+1,28,'#fff')
  cursor(g,0,0,-PI/2,1.38)
 }
 return {update,open(){
  const pos=s.free?s.orbit:s
  let id=5
  if(current&&current===sightDest)id=5
  else if(current&&schoolStops.includes(current))chooseSite(schools[schoolStops.indexOf(current)])
  else if(current===pts[1]&&pos.x>945)id=5
  else if(current&&courts.includes(current)){id=4;saved[4]=current}
  else if(current&&greenStops.includes(current)){id=3;saved[3]=current}
  else if(current&&!venues.includes(current)){
   id=outer.includes(current)||(!pts.includes(current)&&onOuter(current[1],current[2]))?1:0
   saved[id]=current
  }
  if(!current&&page===4){
   const [x,z]=s.free?saved[4][4]:saved[4].slice(1)
   if(hypot(pos.x-x,pos.z-z)<1)id=4
  }
  const campus=schoolAt(pos.x,pos.z)
  if(!current&&campus&&campus!==site)chooseSite(campus)
  focusHome=current===pts[1]
  category(id);$('mapPanel').scrollTop=document.querySelector('#mapPanel aside').scrollTop=0;layer(satelliteView)
 }}
}
