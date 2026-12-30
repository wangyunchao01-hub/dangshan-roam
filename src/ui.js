import track from './fountain.mp3'
import {mixFountain} from './fountain-clock.js'
import {landscapeAt} from './landmark-plan.js'
import {afloatMode,moor,startVoyage,nearVault} from './navigation-water.js'
import {rideMenu} from './ride-menu.js'
import {schoolLinks} from './school-links.js'
import {jtPreview,cityWide} from './jt-mode.js'
import {riverTour} from './jt-tour.js'
import {fieldReview} from './survey.js'

import {schools,schoolAt} from './satellites.js'
import {THIRD} from './chase.js'
import {startCityCruise,startSchoolCruise} from './citydrive.js'
import {venues,goldView} from './venues.js'
import {startCruise} from './cruise.js'
import data from './data.json'
import district from './district.json'
import compounds from './compounds.json'
import park from './civic-space.js'
import lanes from './lanes.json'
import {inside} from './region.js'
import {mapUI} from './map.js'
import {nearest} from './routes.js'
const $=id=>document.getElementById(id),{sin,cos,PI,abs,min,max,hypot}=Math
function drawDial(speed){
 const g=$('gauge').getContext('2d')
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,420,378);g.translate(210,206)
 let bg=g.createRadialGradient(0,0,38,0,0,207)
 bg.addColorStop(0,'#071e29c4');bg.addColorStop(.65,'#0c2330ad');bg.addColorStop(1,'#03192900')
 g.fillStyle=bg;g.fillRect(-210,-210,420,390)
 let start=.763*PI,end=2.237*PI
 for(let i=0;i<=55;i++){
  let a=start+(end-start)*i/55,r=i%5===0?154:164
  g.beginPath();g.moveTo(r*cos(a),r*sin(a));g.lineTo(179*cos(a),179*sin(a));g.lineWidth=i%5?3:5
  g.strokeStyle=i*2<=speed?'#ffd069':i>=49?'#fc9e7e':'#ffffffb8';g.stroke()
 }
 for(let t of [0,1]){
  g.beginPath();g.arc(0,0,190,start,t?start+(end-start)*max(.015,min(1,speed/110)):end)
  g.lineWidth=t?8:4;g.strokeStyle=t?'#ffd052':'#efffffa1';g.stroke()
 }
}
function audio(){
 let ctx,gain,master,a,b,road
 return (s,on)=>{
  if(!ctx&&on){
   ctx=new AudioContext();master=ctx.createGain();gain=ctx.createGain();gain.gain.value=0
   a=ctx.createOscillator();b=ctx.createOscillator();a.type='triangle';b.type='sine'
   a.connect(gain);b.connect(gain);gain.connect(master)
   let n=ctx.createBufferSource(),buf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
   let p=buf.getChannelData(0)
   for(let i=0;i<p.length;i++)p[i]=(Math.random()-.5)
   n.buffer=buf;n.loop=true;let f=ctx.createBiquadFilter();f.frequency.value=680;f.type='lowpass'
   road=ctx.createGain();road.gain.value=0;n.connect(f);f.connect(road);road.connect(master)
   master.gain.value=0;master.connect(ctx.destination);a.start();b.start();n.start()
  }
  if(!ctx)return
  if(on)ctx.resume()
  mixFountain(ctx,track,s)
  let v=s.walk?0:abs(s.speed),t=ctx.currentTime
  master.gain.setTargetAtTime(s.sound&&!s.pause&&!s.free?.55:0,t,.12)
  gain.gain.setTargetAtTime(s.walk||s.transport==='bike'?0:.029+v*.0017,t,.09)
  a.frequency.setTargetAtTime(40+v*3.4,t,.10);b.frequency.setTargetAtTime(81+v*6.8,t,.14)
  road.gain.setTargetAtTime(.012+v*.012,t,.16)
 }
}
export function interfaceUI(s,{jump,walk,cam,orbit,clearCamera}){
 let timer,modal=null,clock=0,quietAt=7,wasWalk=false,prev=-1
 const sound=audio()
 document.addEventListener('visibilitychange',()=>sound(s,false))
 const msg=(text,t=2300)=>{
  $('toast').textContent=text;$('toast').hidden=false
  clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,t)
 }
 const allCity=()=>$('districtTab').getAttribute('aria-pressed')==='true'
 const setTour=()=>{$('tour').textContent=s.cruise?'结束自动巡游':allCity()?'全城自动巡游　·　14.26 km':'沿河自动巡游   ·   3.18 km'}
 $('categories').addEventListener('click',setTour)
 function panel(which){
  if(which===modal)which=null
  clearCamera();s.pressed.clear();modal=which;s.pause=!!which
  $('depart').hidden=which!=='depart'
  $('hud').inert=which==='depart'
  $('overlay').hidden=!which||which==='depart';$('mapPanel').hidden=which!=='map';$('instructions').hidden=which!=='help'
  if(which==='map'){map.open();setTour()}
  if(!which){quietAt=clock+4;document.activeElement?.blur()}
  sound(s,false)
 }
 const map=mapUI(s,jump,()=>panel(null),msg,orbit,(value,keepWalk=false)=>{if(!value&&s.walk&&!keepWalk)walk();setFree(value);$('freeTip').classList.add('gone')},walk)
 let firstHint=true,tipTimer
 const freeTip=()=>{
  $('freeTip').textContent=s.touch?'单指拖动 · 双指缩放、旋转或上下滑':'左键平移 · 滚轮缩放 · 右键旋转和俯仰'
  $('freeTip').classList.remove('gone');clearTimeout(tipTimer)
  tipTimer=setTimeout(()=>$('freeTip').classList.add('gone'),5200)
 }
 function setFree(value,init=false){
  clearCamera();s.pressed.clear();s.speed=s.steer=0;s.impact=null;s.brake=false
  s.free=value;document.body.classList.toggle('free',value)
  document.querySelector('#freeBtn span').textContent=value?(s.walk?'返回步行':afloatMode(s.transport)?'返回船上':'回到车上'):'自由模式'
  $('freeBtn').setAttribute('aria-pressed',String(value))
  $('toast').hidden=true
  if(value){
   s.cruise=null
   if(!init)orbit.focus(s.x,s.z,s.a,108,.78)
   if(firstHint){freeTip();firstHint=false}
  }
 }
 setFree(s.free,true)
 const review=fieldReview(s,{setFree,jump,orbit,walk,clearCamera})
 const params=new URLSearchParams(location.search)
 function corner(){
  setFree(true);goldView(orbit);$('freeTip').classList.add('gone')
 }
 $('goldBtn').onclick=corner
 let tour
 if(jtPreview&&!cityWide)tour=riverTour(s,{setFree,jump,walk,msg,params,orbit})
 else if(params.has('site'))review.replay()
 else if(params.has('water'))review.water(params.get('water')==='north')
 else if(params.has('ziwei')||!cityWide&&!['corner','test','start','free'].some(key=>params.has(key)))review.ziwei()
 else if(params.has('corner')){
  corner();s.sunset=!params.has('day');$('sun').classList.toggle('on',s.sunset)
 }
 if(cityWide)tour=riverTour(s,{setFree,jump,walk,msg,params,orbit})
 const mall=()=>{orbit.mall();$('freeTip').classList.add('gone')}
 $('mallBtn').onclick=mall
 $('northBtn').onclick=orbit.north
 $('overviewBtn').onclick=orbit.overview
 $('zoomIn').onclick=()=>orbit.zoom(.68)
 $('zoomOut').onclick=()=>orbit.zoom(1/.68)
 $('world').addEventListener('pointerdown',()=>{if(s.free)$('freeTip').classList.add('gone')})
 if(!document.documentElement.requestFullscreen)$('full').hidden=true
 const stopCruise=()=>{
  if(s.cruise){s.cruise=null;s.steer=0;msg('已切回自由驾驶')}
 }
 function changeRide(id){
  const wasWater=afloatMode(s.transport),boat=afloatMode(id)
  panel(null);setFree(false);$('cancel').click();s.cruise=null
  if(s.walk)walk()
  if(boat){
   if(!wasWater){s.shore={x:s.x,z:s.z,a:s.a,id:s.transport};moor(s)}
   s.transport=id;cam(true)
   msg(s.touch?'前进或倒船 · 点「环河巡航」自动过桥':'W / S 控制航速 · A / D 转向 · P 环河巡航 · F 上岸')
  }else{
   const q=wasWater?s.shore:s
   s.transport=id;s.x=q.x;s.z=q.z;s.a=q.a;cam(true)
   msg(s.touch?'按住前进 · 点换乘切换交通工具':'W / S 前进和后退 · A / D 转向 · F 下车')
  }
 }
 rideMenu(changeRide)
 s.goAshore=()=>{if(afloatMode(s.transport))changeRide(s.shore.id)}
 const swap=()=>{panel('depart');$('rides').firstChild.focus({preventScroll:true})}
 if(cityWide&&(!params.has('test')||params.has('choose')))swap()
 function voyage(){
  if(s.cruise){stopCruise();s.speed=0;return}
  setFree(false);startVoyage(s);cam(true)
  $('trip').firstElementChild.textContent='环河巡航'
  msg('从北关出发 · 依次穿过北、东、南、西四座拱桥')
 }
 function cruise(city=false,school=false,second=false){
  panel(null)
  if(s.cruise){stopCruise();s.speed=0;return}
  setFree(false);$('cancel').click();s.pressed.clear();s.impact=null
  s.transport='car'
  if(school)startSchoolCruise(s,jump,second);else if(city)startCityCruise(s,jump);else startCruise(s,jump)
  $('trip').firstElementChild.textContent=second==='square'?'梨花广场试驾':school?'双校区试驾':city?'全城巡游':'沿河巡游'
  if(school){msg(second==='square'?'从隅子口出发 · 沿东升路前往梨花广场':second?'从隅子口出发 · 经老二中前往新二中': '从隅子口出发 · 经老砀中前往新砀中');return}
  msg((city?'全城':'沿河')+'巡游已开始 · 可随时接管',2800)
 }
 s.plazaTrip=()=>{stopCruise();cruise(false,true,'square')}
 $('secondTour').onclick=$('runSecond').onclick=()=>{stopCruise();cruise(false,true,true)}
 $('schoolTour').onclick=$('runSchools').onclick=()=>{stopCruise();cruise(false,true)}
 $('switchRide').onclick=swap
 $('autoBoat').onclick=voyage
 $('tour').onclick=()=>cruise(allCity())
 $('trip').onclick=()=>{if(s.cruise)cruise()}
 for(let button of document.querySelectorAll('#pad button')){
  let key=button.dataset.key
  button.onpointerdown=e=>{
   if(s.free||modal)return
   e.preventDefault();stopCruise();button.setPointerCapture(e.pointerId)
   s.pressed.add(key);button.classList.add('held')
  }
  button.onpointerup=button.onlostpointercapture=button.onpointercancel=()=>{s.pressed.delete(key);button.classList.remove('held')}
  button.oncontextmenu=e=>e.preventDefault()
 }
 const actions={
  KeyX(){setFree(!s.free)},
  KeyJ:swap,KeyP:()=>afloatMode(s.transport)?voyage():cruise(),KeyL:()=>cruise(true),
  KeyC(){if(afloatMode(s.transport)){setFree(false);cam(true);return}if(s.free)setFree(false);cam();msg(['跟车视角','车头视角','高位跟车','空中俯瞰','第三人称 · 拖动环视'][s.mode])},
  KeyZ(){if(!s.free&&!s.walk)cam(true)},
  KeyT(){if(tour)return tour.next();s.sunset=!s.sunset;$('sun').classList.toggle('on',s.sunset);msg(s.sunset?'亮灯':'晴天')},
  KeyB(){s.sound=!s.sound;$('audio').classList.toggle('on',s.sound);$('audio').title=(s.sound?'关闭':'开启')+'声音  B';sound(s,true);msg(s.sound?'声音已开启':'声音已关闭')},
  KeyF(){if(afloatMode(s.transport)){s.goAshore();return}if(s.free)setFree(false);stopCruise();walk();msg(s.walk?(s.touch?'步行 · 拖动环视，点「返回车内」上车':'步行 · 拖动环视，按 F 回到车内'):'已回到车内')},
  KeyR(){
   if(s.free){orbit.overview();return}
   if(afloatMode(s.transport)){moor(s,true);cam(true);msg('已回到航道');return}
   let p=nearest(s.x,s.z),a=p.a
   if(cos(s.a-a)<0)a+=PI
   jump(p.x,p.z,a);msg('已回到道路')
  },
  KeyY(){setFree(true);orbit.overview();$('freeTip').classList.add('gone')},
  KeyM(){panel('map')},KeyH(){panel('help')},Escape(){panel(modal?null:'help')},
  KeyV(){$('hud').hidden=!$('hud').hidden},
  KeyG(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>msg('请用浏览器菜单进入全屏'))}
 }
 for(let [id,code] of Object.entries({freeBtn:'KeyX',alumni:'KeyY',miniwrap:'KeyM',help:'KeyH',credit:'KeyH',sun:'KeyT',audio:'KeyB',camera:'KeyC',camHome:'KeyZ',full:'KeyG',walk:'KeyF',getout:'KeyF',swap:'KeyC',backcar:'KeyF',reset:'KeyR'})){
  $(id).onclick=()=>{actions[code]();$(id).blur()}
 }
 $('credit').onclick=()=>{panel('help');document.querySelector('details').open=true}
 for(let el of document.querySelectorAll('.x,#resume'))el.onclick=()=>panel(null)
 $('overlay').onclick=e=>{if(e.target===$('overlay'))panel(null)}
 $('downloadData').onclick=()=>{
  let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...data,district,lanes,park,compounds,schools,schoolLinks})],{type:'application/json'}));a.download='砀山环城河_场景数据_ODbL.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
 }
 addEventListener('keydown',e=>{
  if(e.metaKey||e.ctrlKey||e.altKey)return
  let k=e.code
  if(modal==='depart'){
   if(e.repeat)return
   if(k==='Escape'||k==='KeyJ')panel(null)
   if(/^Digit[1-5]$/.test(k))$('rides').children[+k[5]-1].click()
   return
  }
  if(modal&&!['KeyM','KeyH','Escape'].includes(k))return
  if(tour&&/^Digit[0-9]$/.test(k)&&!s.pause){if(!e.repeat)tour.visit((+k[5]+9)%10);return}
  if(k==='Space'||k.startsWith('Arrow'))e.preventDefault()
  if(actions[k]){if(!e.repeat)actions[k]();return}
  if(['KeyW','KeyS','KeyA','KeyD','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k))stopCruise()
  s.pressed.add(k)
 })
 addEventListener('keyup',e=>s.pressed.delete(e.code))
 addEventListener('blur',()=>{s.pressed.clear();s.speed=0})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){s.pressed.clear();s.speed=0}})
 addEventListener('pointermove',e=>{if(e.clientY>innerHeight*.85)quietAt=clock+3})
 return t=>{
  clock=t; tour?.update()
  $('camHome').hidden=s.walk||s.free
  $('getout').hidden=!s.touch||s.walk||s.free||!!s.cruise||abs(s.speed)>1.5
  const center=s.mode===THIRD?'回正':'第三人称'
  if($('camHomeLabel').textContent!==center)$('camHomeLabel').textContent=center
  const boating=afloatMode(s.transport)
  $('autoBoat').hidden=!boating||s.free||!!s.cruise
  if($('walk').lastChild.data!==(boating?' 上岸':' 下车')){
   $('walk').lastChild.data=boating?' 上岸':' 下车';document.querySelector('[data-key=KeyS]').textContent=boating?'倒船':'倒车';$('getout').textContent=boating?'上岸':'下车'
  }
  $('trip').hidden=!s.cruise
  if(s.cruise)$('progress').textContent=Math.round(100*s.cruise.progress)+'%'
  if(s.completed==='schoolDone'&&s.mode===THIRD&&Math.abs(s.view)<.1)s.view=-.98
  if(s.completed){msg(s.completed==='squareDone'?'到达梨花广场北侧 · 下车沿中轴步行到主楼':s.completed==='sailed'?'已穿过四关桥 · 环河一周':s.completed==='secondDone'?'到达新二中东门 · 下车进校':s.completed==='schoolDone'?'已到新砀中南门对面 · 下车走斑马线进校':s.completed==='cityDone'?'已完成全城巡游':s.completed==='done'?'已完成环河一圈':'已停止巡游，可自由驾驶');s.completed=null}
  let {x,z}=s.free?s.orbit:s
  let p=nearest(x,z),name=p.road.name
  if(hypot(x,z)<28)name='隅子口'
  else if(x>=0&&x<=164&&Math.abs(z)<14&&p.road.name.startsWith('人民'))name='人民中路'
  else if(z< -313&&z> -361&&Math.abs(x+25)<16)name='北关桥'
  else if(x< -525&&x> -563&&Math.abs(z)<16)name='西关桥'
  else if(x>482&&x<540&&abs(z-10)<15)name='东关桥'
  else if(z>327&&z<383&&abs(x-14)<17)name='南关桥'
  else if(p.d>p.road.w/2+9)name=s.walk?'街巷漫步':inside(x,z,data.land)?'老城街巷':'城区街巷'
  if((s.walk||s.free)&&p.d>p.road.w*.5+2.3&&x>-800&&x<800&&z>-680&&z<620){
   if(park.lawn.some(([q,...rest])=>inside(x,z,q)&&!rest.some(r=>inside(x,z,r))))name='环城河公园'
   if(x>-25&&x<171&&z< -406&&z> -669&&park.courts.some(([q,...rest])=>inside(x,z,q)&&!rest.some(r=>inside(x,z,r))))name='嘉泰广场'
   if(inside(x,z,district.field))name='北岸球场'
   if(park.deck.some(([q,...rest])=>inside(x,z,q)&&!rest.some(r=>inside(x,z,r))))name='亲水栈道'
  }
  if(hypot(x-district.gate[0],z-district.gate[1])<17)name='北关牌楼'
  else if(hypot(x-district.gateWest[0],z-district.gateWest[1])<17)name='西关牌楼'
  else if(hypot(x+78,z+557)<23)name='梨王阁'
  else if(x< -37&&x> -425&&z< -487&&z> -656&&(!inside(x,z,data.river)||s.free&&s.orbit.distance>135))name='砀山古城'
  else if(x< -14&&x> -72&&z< -14&&z> -44)name='好又多购物中心'
  else if(hypot(x+362,z+288)<21)name='砀山县实验小学'
  else if(hypot(x+228,z-131)<24)name='香港商城'
  if(s.free){
   if(s.orbit.distance>1460)name='全城视角'
   else if(s.orbit.distance>650&&hypot(x,z)<360)name='老城全景'
   else if(x>5&&x<48&&Math.abs(z)<14)name='隅子口'
   else if(x>=14&&x<157&&z< -20&&z>=-88)name='居然之家'
   else if(x>181&&x<309&&z< -8&&z> -106)name='在水一方北区'
   else if(x>312&&x<480&&z>20&&z<307)name='在水一方南区'
   else if(x>=22&&z>=22&&x<164&&z<182)name='万达广场'
   else if(x>24&&x<242&&z>=192&&z<=300)name='梨花里'
   else if(!['砀山古城','梨王阁','环城河公园','亲水栈道'].includes(name)&&p.d>14&&inside(x,z,data.river)&&!inside(x,z,data.land))name='环城河'
   if(s.orbit.distance<150){
    let shop=venues.find(p=>hypot(p[1]-x,p[2]-z)<5)
    if(shop)name=shop[0]
   }
   $('northBtn').firstElementChild.style.transform='rotate('+(-s.orbit.yaw-PI/2)+'rad)'
  }
  const area=s.free&&s.orbit.distance>1460?null:schoolAt(x,z)
  if(area){
   const close=area.spots.find(q=>hypot(q.view[0]-x,q.view[1]-z)<8||s.walk&&hypot(q.walk[0]-x,q.walk[1]-z)<6)
   name=s.free&&s.orbit.distance>280?area.name+'全景':close?.name||(p.d<10?p.road.name:area.name)
  }
  if(boating&&!s.free)name=nearVault(x,z,1)?.name||'环城河航道'
  const sight=landscapeAt(x,z)
  if(sight)name=sight.name
  if(s.free&&s.sight&&hypot(x-s.sight[1][0],z-s.sight[1][1])<64)name=s.sight[0]
  const zone=sight?.name||area?.name||(s.free&&s.orbit.distance>1460?'全城漫游':p.road.kind==='link'?'校区连接路':'环城河')
  const last=document.querySelector('.zone').lastChild
  if(last.data!==zone)last.data=zone
  if($('road').textContent!==name)$('road').textContent=name
  let speed=Math.round(abs(s.speed)*3.6)
  if(speed!==prev){drawDial(speed);$('km').textContent=speed;prev=speed}
  $('distance').textContent=(s.dist/1000).toFixed(2)+' km'
  $('gear').textContent=s.speed<-.1?'R':speed?'D':'P'
  $('hints').classList.toggle('quiet',t>quietAt&&speed>1)
  if(wasWalk!==s.walk){
   $('dial').hidden=$('hints').hidden=s.walk;$('backcar').hidden=!s.walk;wasWalk=s.walk
   document.querySelector('[data-key=KeyS]').textContent=s.walk?'后退':boating?'倒船':'倒车'
   document.querySelector('[data-key=KeyA]').setAttribute('aria-label',s.walk?'向左平移':'左转')
   document.querySelector('[data-key=KeyD]').setAttribute('aria-label',s.walk?'向右平移':'右转')
  }
  if(s.impact){if(s.impact==='waterEdge'&&$('toast').hidden)msg('请向航道中央转向，或按 R 回到航道');if(s.impact==='campus'&&$('toast').hidden)msg(s.touch?'到校门了 · 点下车步行':'到校门了 · 按 F 步行');if(s.impact==='limit'&&$('toast').hidden)msg(area?'请沿连接路返回主城':'已到扩建边界 · 按 R 回到道路');if(s.impact==='bank'&&$('toast').hidden)msg('已到岸边 · 倒车或按 R 回到道路');s.impact=null}
  sound(s,false);map.update(t)
 }
}
