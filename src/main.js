import {transports} from './transports.js'
import {bridgeHeight,placeOnRoad} from './arches.js'
import {afloatMode,nearVault} from './navigation-water.js'
import {worldOverview} from './world-overview.js'
import {motorPool} from './jt-motoring.js'
import {cityWide,jtPreview,jtLite} from './jt-mode.js'
import {jtWeather} from './jt-sky.js'
import * as T from 'three'
import {network} from './region.js'
import data from './data.json'
import {addParked} from './parked.js'
import {parkedCollisions} from './physics.js'
import {attachCar} from './blender-assets.js'
import {createCar} from './car.js'
import {createLife} from './life.js'
import {createWorld} from './world.js'
import {weather} from './sky.js'
import {place,step,cast,toggleWalk} from './physics.js'
import {nearest,surfaceRoad} from './routes.js'
import {sin,cos,PI,min,max,abs,atan2,clamp,hypot} from './geom.js'
import {explore,touchDevice} from './explore.js'
import {thirdPerson,treeSightline,THIRD} from './chase.js'
import {interfaceUI} from './ui.js'
const el=id=>document.getElementById(id)
function init(){
 const opts=new URLSearchParams(location.search),compact=touchDevice||opts.get('mobile')==='1'
 document.body.classList.toggle('touch',compact)
 let renderer=new T.WebGLRenderer({antialias:!compact,alpha:false,powerPreference:'high-performance',canvas:el('world')})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(56,1,.12,32000)
 const s={transport:'car',x:0,z:0,a:0,cam:0,speed:0,steer:0,dist:0,view:0,pitch:0,mode:THIRD,walk:false,zoom:1,sunset:false,pause:false,pressed:new Set(),sound:false}
 const sky=(jtPreview?jtWeather:weather)(scene),world=createWorld(scene),bays=[]
 parkedCollisions(addParked(scene,bays))
 const life=createLife(scene,network,s)
 const renderRide=transports(scene),car=createCar();scene.add(car.group)
 if(cityWide)attachCar(car).catch(e=>console.warn('汽车沿用旧版车身',e))
 const traffic=jtPreview?motorPool(scene,renderer,car,s):null
 const canvas=el('world'),orbit=explore(s,canvas,camera),mask=treeSightline(scene,canvas),chase=thirdPerson(s,camera,mask)
 let drag=null
 const clearCamera=()=>{orbit.cancel();chase.cancel();drag=null}
 s.free=opts.has('free')?opts.get('free')!=='0':compact
 s.touch=compact
 let then=performance.now(),time=0,lastUI=-1,dark=0,night=0,hold=0,frames=0,fps=0,elapsed=0,low=false
 let ratio=min(devicePixelRatio,jtPreview&&jtLite?1.22:compact?1.55:1.5,1900/innerWidth)
 function size(){
  clearCamera();orbit.resize();renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
 }
 size();addEventListener('resize',size)
 function jump(x,z,a){
  if(afloatMode(s.transport))s.transport=s.shore?.id||'car'
  clearCamera();s.cruise=null;place(s,x,z,a);s.mode=THIRD;chase.reset();hold=0;s.impact=null
 }
 jump(-334,-308,Math.atan2(9,487))
 function walk(){
  clearCamera();toggleWalk(s)
  if(!s.walk&&s.mode===THIRD)chase.reset()
 }
 function cam(recenter=false){
  if(s.walk)walk()
  clearCamera()
  const smooth=recenter&&s.mode===THIRD
  s.mode=recenter?THIRD:(s.mode+1)%5
  chase.reset(smooth)
  if(!smooth)s.cam=s.a
 }
 const overview=worldOverview(s,camera,orbit)
 const ui=interfaceUI(s,{orbit,jump,walk,cam,clearCamera})
 if(s.sunset)dark=1
 if(s.night)night=1
 if(opts.has('start'))jump(...opts.get('start').split(',').map(Number))
 if(opts.has('cam')&&/^[0-4]$/.test(opts.get('cam')))s.mode=+opts.get('cam')
 canvas.oncontextmenu=e=>e.preventDefault()
 canvas.addEventListener('gesturestart',e=>e.preventDefault(),{passive:false})
 canvas.addEventListener('gesturechange',e=>e.preventDefault(),{passive:false})
 canvas.onpointerdown=e=>{
  if(s.pause)return
  canvas.setPointerCapture(e.pointerId)
  if(s.free){orbit.down(e);return}
  if(!s.walk&&s.mode===THIRD){chase.down(e);return}
  if(!drag)drag=[e.clientX,e.clientY,e.pointerId]
 }
 canvas.onpointermove=e=>{
  if(s.pause)return
  if(s.free){orbit.move(e);return}
  if(!s.walk&&s.mode===THIRD){chase.move(e);return}
  if(!drag||drag[2]!==e.pointerId)return
  let dx=e.clientX-drag[0],dy=e.clientY-drag[1];drag=[e.clientX,e.clientY,e.pointerId]
  if(s.walk)s.a+=dx*.005
  else s.view-=dx*.006
  s.pitch=clamp(s.pitch+(s.walk?-1:1)*dy*.004,s.walk?-1.3:-.23,s.walk?1.35:1.02);hold=1.6
 }
 canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
  orbit.up(e);chase.up(e);if(drag?.[2]===e.pointerId)drag=null
 }
 addEventListener('blur',clearCamera)
 canvas.onwheel=e=>{e.preventDefault();if(s.pause)return
  if(s.free){orbit.zoom(Math.exp(clamp(e.deltaY*(e.ctrlKey?.012:.0018),-.6,.6)),{x:e.clientX,y:e.clientY});return}
  if(!s.walk&&s.mode===THIRD){
   const dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1)
   chase.zoom(Math.exp(clamp(dy*(e.ctrlKey?.01:.00155),-.55,.55)));return
  }
  s.zoom=clamp(s.zoom*Math.exp(e.deltaY*.0013),s.mode===0?.83:.65,s.mode===3?11.5:2.7);e.preventDefault()}
 let look=new T.Vector3()
 function tick(now){
  let delta=(now-then)/1000;then=now
  if(s.pause&&frames>0){requestAnimationFrame(tick);return}
  let dt=s.pause?0:min(.092,max(0,delta))
  if(dt>0){
   if(!s.free)for(let i=0,n=Math.ceil(dt/.009);i<n;i++)step(s,s.pressed,dt/n)
   time+=dt;hold-=dt
   if(s.mode!==THIRD&&!drag&&hold<=0&&!s.walk&&abs(s.speed)>1){
    s.view=atan2(sin(s.view),cos(s.view))*Math.exp(-dt*4);s.pitch*=Math.exp(-dt*4)
   }
   night+=((s.night?1:0)-night)*(1-Math.exp(-dt*2.9))
   dark+=((s.sunset?1:0)-dark)*(1-Math.exp(-dt*2))
  }
  let {x,z,a,mode,walk,view,pitch,zoom,speed}=s
  let p=walk?s.park:s,near=surfaceRoad(p.x,p.z)
  const water=afloatMode(s.transport)
  let y=water?-1.21:bridgeHeight(p.x,p.z)+.013+.113*clamp((near.d-near.road.w/2+.55)*1.28)
  car.group.position.set(p.x,y,p.z);placeOnRoad(car.group,p.x,p.z,p.a,true)
  car.update(walk?0:speed,-s.steer,!!s.brake,dark,dt)
  s.cam+=atan2(sin(a-s.cam),cos(a-s.cam))*(1-Math.exp(-dt*8.7))
  let angle=s.cam+view,dx=cos(angle),dz=sin(angle),shake=s.shake*sin(time*82)
  const visible=s.free||walk||mode!==1
  car.group.visible=visible&&s.transport==='car'
  renderRide(s,p,y,dt,time,visible)
  if(s.free||walk||mode!==THIRD)mask()
  if(s.free)orbit.tick(now,dt,look)
  else if(!walk&&mode===THIRD)chase.tick(look,dt,y,shake)
  else if(walk||mode===1){
   let xp=walk?x:x+cos(a)*1.92,zp=walk?z:z+sin(a)*1.92
   let head=walk?1.71+bridgeHeight(x,z)+(speed>0?.027*sin(time*10):0):1.43+y
   let f=a+(walk?0:view)
   camera.position.set(xp,head,zp)
   look.set(xp+cos(f)*cos(pitch),head+sin(pitch)-(walk?0:.082),zp+sin(f)*cos(pitch))
  }else{
   let l=mode===0?8.05:mode===2?18:61,phi=clamp((mode===0?.297:mode===2?.635:1.08)+pitch,.045,1.54)
   let dist=l*zoom+.044*abs(speed)
   camera.position.set(x-dx*dist*cos(phi),1.24+y+dist*sin(phi)+shake,z-dz*dist*cos(phi))
   if(mode===0||mode===2){
    if(cast(x,z,1.44,camera.position)&&hypot(camera.position.x-x,camera.position.z-z)<2.5)car.group.visible=false
   }
   let q=(mode===0?5.6:mode===2?6.5:6)*min(zoom,1.6)
   look.set(x+dx*q,(mode===0?.79:1.32)+y,z+dz*q)
  }
  if(water&&!s.free){
   // Lower the boom before the bow reaches the parapet, and keep it low
   // until the camera has cleared the opposite portal.
   const b=nearVault(x,z,26)
   if(b){
    const [,v]=b.local(x,z)
    const r=clamp((abs(v)-b.width-9)/14),k=1-r*r*(3-2*r)
    camera.position.lerp(new T.Vector3(x-5.64*dx,.72,z-5.64*dz),k)
    look.lerp(new T.Vector3(x+2.8*dx,-.39,z+2.8*dz),k)
   }
  }
  // Keep enough depth precision for centimetre-scale pavement layers
  // at the citywide zoom, including tall portrait viewports.
  let clip=s.free?max(.13,camera.position.y*.0025,(camera.position.y-105)*.14):.12
  if(Math.abs(clip-camera.near)>.01){camera.near=clip;camera.updateProjectionMatrix()}
  camera.lookAt(look)
  let h=camera.position.y
  let ox=s.free?s.orbit.x:x,oz=s.free?s.orbit.z:z
  for(const refresh of bays)refresh(ox,oz,h,dark)
  world(ox,oz,h,time,dark,night,p);life(dt,ox,oz);sky(camera,ox,oz,time,dark,low||compact,night)
  if(h>105)scene.fog.density=Math.min(scene.fog.density,.34/h)
  if(compact||s.free&&h>100){
   renderer.shadowMap.autoUpdate=false
   renderer.shadowMap.needsUpdate=frames%(h>105?12:3)===0
  }else renderer.shadowMap.autoUpdate=true
  traffic?.(dt,dark,night,low)
  renderer.render(scene,camera);overview()
  if(!frames){el('loading').hidden=true;document.documentElement.dataset.ready='true'}
  if(now-lastUI>40){ui(time,dt);lastUI=now}
  frames++
  if(frames>10&&dt>0){
   elapsed+=delta;fps++
   if(elapsed>3){
    let rate=fps/elapsed
    if(rate<27&&ratio>.78){ratio=max(.78,ratio*.82);size()}
    low=rate<23
    if(opts.has('test'))console.log('perf',Math.round(rate),renderer.info.render.calls,renderer.info.render.triangles,ratio)
    elapsed=fps=0
   }
  }
  requestAnimationFrame(tick)
 }
 if(opts.has('test'))window.sim={s,jump,scene,camera,renderer,step,car,nearest}
 requestAnimationFrame(tick)
}
try{init()}catch(e){el('loading').textContent='启动未完成 · 请用支持 WebGL 2 的新版 Chrome 或 Safari 打开。'+e.message;console.error(e)}
