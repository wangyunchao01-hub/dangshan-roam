import {scenes} from './landmark-plan.js'
import {cityWide,jtLite} from './jt-mode.js'
import {schools} from './satellites.js'
const stops=cityWide?[
 ['隅子口',-63,-1,.013,0,true],
 ['万达广场',45,42.6,-.72,-.054,false,[56,.45,0]],
 ['西岸跑道',-735.1,-25.96,-1.25,-.043,false,[-762,-2,.04]],
 ['南河栈道',83.31,327.19,.21,-.06,false,[88,314.5,0]],
 ['东岸绿道',720.93,100.45,1.89,-.047,false,[757,84,1.87]],
 ['嘉泰广场',94,-551,2.039,.008,false,[67.6,-445,-1.56]],
 ['宴嬉路',182,-653,.438,0,true],
 ['道北路',-413,808,-.046,0,true],
 ['新砀中',...schools[0].spots[0].walk,-.02,false,schools[0].street.drive],
 ['老砀中',...schools[1].spots[0].walk,.155,false,schools[1].street.drive],
 ['古城水岸',-298.6,-531.8,.33,-.06,false,[-310,-598,0]],
 ['东升路',957,-28,1.737,0,true],
 ['红山路',-1176,303,-1.49,0,true],
 ['芒砀南路',11,249,-1.59,0,true],
 ...schools.filter(s=>s.second||s.extension).map(s=>[s.name,...s.spots[0].walk,.21,false,s.street.drive])
]:[
 ['南桥栈道',100,-451,.015,-.065],
 ['湖心亭',161,-438.5,-1.88,-.042],
 ['北桥望水',156.52,-535,2.2,-.08],
 ['林下步道',241.5,-555.88,1.708,-.074],
 ['滨水跑道',233,-535.38,-.032,-.045],
 ['宴嬉路试驾',182,-653,.438,0,true]
]
export function riverTour(s,{setFree,jump,walk,msg,params,orbit}){
 const el=id=>document.getElementById(id)
 document.title=cityWide?'砀山环城河漫游 · 全城写实版':'嘉泰广场 · 砀山环城河漫游'
 document.body.classList.add(cityWide?'citywide':'jiatai')
 const label=['晴天','日落','入夜']
 const node=document.createElement('div')
 node.id='jt-tour'
 node.innerHTML='<button class="glass" id="jt-open" aria-expanded="false">'+(cityWide?'全城漫游':'嘉泰广场')+' <b>·</b> <span></span></button><div id="jt-list" class="glass" hidden><div id="jt-times"></div><div id="jt-places"></div><button id="jt-quality"></button><button id="jt-school">逛砀中　↗</button></div>'
 el('hud').appendChild(node)
 const list=el('jt-list'),open=el('jt-open'),hide=()=>{list.hidden=true;open.setAttribute('aria-expanded','false')}
 open.onclick=()=>{list.hidden=!list.hidden;open.setAttribute('aria-expanded',String(!list.hidden));open.blur()}
 document.addEventListener('pointerdown',e=>{if(!node.contains(e.target))hide()})
 let slot=0,station=0
 function time(i){
  slot=i;s.sunset=i>0;s.night=i===2
  el('sun').classList.toggle('on',i>0)
  el('sun').title='切换到'+label[(i+1)%3]+'  T'
  open.querySelector('span').textContent=label[i]
  for(const [j,b] of [...el('jt-times').children].entries())b.setAttribute('aria-pressed',String(j===slot))
 }
 function visit(i){
  if(!stops[i])return
  const [,x,z,a,pitch,drive,parking]=stops[i]
  station=i;s.sight=null
  el('cancel').click()
  setFree(false)
  if(drive)jump(x,z,a)
  else{
   jump(...(parking||[67.6,-445,-1.56]));walk()
   Object.assign(s,{x,z,a,cam:a,pitch})
  }
  hide();el('freeTip').classList.add('gone')
 }
 label.forEach((t,i)=>{
  const b=document.createElement('button')
  b.textContent=t;b.onclick=()=>{time(i);hide()}
  el('jt-times').appendChild(b)
 })
 stops.forEach(([title],i)=>{
  const b=document.createElement('button')
  b.innerHTML=(i<10?'<kbd>'+((i+1)%10)+'</kbd>':'')+title;b.onclick=()=>visit(i)
  el('jt-places').appendChild(b)
 })
 const actions=document.createElement('div')
 actions.hidden=true;actions.id='sightActions';actions.className='glass'
 actions.innerHTML='<button>步行</button><button>开车</button><button>导航</button><button title="从隅子口沿路开到广场北侧">试驾</button><button id="musicJet" hidden>开音乐</button><button>下一处 →</button>'
 el('hud').appendChild(actions)
 function focus(i){
  if(i===6||i===7)time(i-5)
  s.sight=scenes[i];actions.children[3].hidden=i!==0
  el('musicJet').hidden=i!==0&&i!==5
  const [name,[x,z,a,d,t,h]]=s.sight
  el('cancel').click()
  setFree(true)
  const portrait=innerHeight/innerWidth
  if(i===5&&portrait>1.24)orbit.focus(x,z,a-.39,154,.31,h)
  else orbit.focus(x,z,a,d*Math.max(1,Math.min(2.45,portrait)),t,h)
  el('freeTip').classList.add('gone');hide()
 }
 if(cityWide){
  const places=document.createElement('div')
  places.id='landmarks'
  for(const [i,[name]] of scenes.entries()){
   const b=document.createElement('button')
   b.textContent=name;b.onclick=()=>focus(i);places.append(b)
  }
  list.insertBefore(places,el('jt-places'))
  s.focusLandmark=focus
  actions.onclick=e=>{
   const item=s.sight
   if(!item||e.target.tagName!=='BUTTON')return
   const i=[...actions.children].indexOf(e.target)
   if(i===4){el('audio').click();return}
   if(i===5)return focus((scenes.indexOf(item)+1)%scenes.length)
   const [name,,parking,[x,z,a,pitch]]=item
   setFree(false);s.sight=null
   if(i===3)return s.plazaTrip()
   if(i===2){s.sightGuide([name,...parking]);return}
   if(i===1)s.transport='car'
   jump(...parking)
   if(i===0){walk();Object.assign(s,{x,z,a,cam:a,pitch})}
  }
 }
 function update(){
  const q=s.sight
  const music=el('musicJet')
  if(music&&!music.hidden&&music.getAttribute('aria-pressed')!==String(s.sound)){
   music.setAttribute('aria-pressed',String(s.sound))
   music.textContent=s.sound?'关音乐':'开音乐'
  }
  actions.hidden=!q||!s.free||Math.hypot(q[1][0]-s.orbit.x,q[1][1]-s.orbit.z)>90||s.orbit.distance>920
 }
 const quality=el('jt-quality')
 quality.textContent=(jtLite?'轻量画质　换高清':'高清画质　换轻量')+' ↻'
 quality.onclick=()=>{
  const u=new URL(location.href)
  u.searchParams.set('quality',jtLite?'high':'lite');u.searchParams.set('spot',station+1);u.searchParams.set('time',slot)
  location.replace(u.href)
 }
 el('jt-school').onclick=()=>{hide();el('alumni').click()}
 const chosen=Number(params.get('spot'))-1
 if(!cityWide||stops[chosen]||!['free','test','site','start','water','ziwei','corner'].some(k=>params.has(k)))visit(stops[chosen]?chosen:0)
 time(['1','2'].includes(params.get('time'))?+params.get('time'):s.sunset?1:0)
 if(cityWide)el('jt-school').hidden=true
 const binding=[...document.querySelectorAll('#instructions kbd')].find(k=>k.textContent==='T')
 binding.nextSibling.textContent=' 晴天、日落和夜景'
 document.querySelector('#instructions h1').insertAdjacentHTML('afterend',cityWide?'<p>全城写实版 · 按 1–9、0 直达十处街景。左上角「全城漫游」还可到其他片区。按 T 切换晴天、日落和入夜。切换画质后会重新载入上次选择的站点。</p>':'<p>嘉泰广场样区 · 按 1–6 直达栈道、岛上、北桥、园路、跑道与车道。按 T 切换晴天、日落和夜景。左上角可切换高清与轻量画质，切换会重新载入所选观察点。</p>')
 return {update,next(){time((slot+1)%3);hide()},visit}
}
