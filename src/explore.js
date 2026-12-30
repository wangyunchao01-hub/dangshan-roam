import {landscapes} from './landmark-plan.js'
import {schools} from './satellites.js'
import data from './data.json'
import district from './district.json'
import {inside,outerHeight} from './region.js'
import {PI,sin,cos,hypot,atan2,min,max,clamp} from './geom.js'
const NORTH=-PI/2,rad=PI/180,angle=t=>atan2(sin(t),cos(t))
const mobile=matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints>0 && matchMedia('(hover:none)').matches)
export const touchDevice=mobile
const footprints=[...landscapes.flatMap(s=>s.buildings),...schools.flatMap(s=>s.buildings),...district.bld.map(([p,h,style])=>[p,outerHeight(h,style)]),...data.bld.map(([,p,n,,id,style])=>[p,style==='juran'?27.7:style==='hanting'?9.1:3.08*n+(style==='lihua'?5:3.4)]),
 ...data.bld.filter(b=>b[5]==='gold').map(b=>[b[6],24.4]),...data.towers.map(([x,z,w,d,h])=>[[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],h]),[data.mall,29]].map(([p,h])=>{
 let xs=p.map(q=>q[0]),zs=p.map(q=>q[1]);return {p,h,l:min(...xs),r:max(...xs),t:min(...zs),b:max(...zs)}
})
function roof(x,z){
 let y=0
 for(let b of footprints)if(x>b.l&&x<b.r&&z>b.t&&z<b.b&&inside(x,z,b.p))y=max(y,b.h)
 return y
}
export function explore(s,canvas,camera){
 const o=s.orbit={x:18,z:15,yaw:.764,tilt:.67,distance:162,height:0,hx:0,hz:0,span:1}
 const touches=new Map()
 let start=null,previousTap=null,animation=null,resetZoom=false
 // One continuous camera domain, including the unbuilt gap. Fit the
 // 5.8 km extent in both portrait and landscape with margins for controls.
 const size=()=>Math.max(6030,7350*innerHeight/innerWidth)
 const bound=()=>{
  o.distance=clamp(o.distance,9,size()*2.6)
  o.tilt=clamp(o.tilt,o.height>=4?-.35:.113,1.555)
  o.yaw=angle(o.yaw)
  o.x=clamp(o.x,-4720,4380)
  o.z=clamp(o.z,-2930,4710)
 }
 const cancel=()=>{start=null;touches.clear();previousTap=null;animation=null}
 function snap(values,animate=false){
  start=null;touches.clear();animation=null;resetZoom=false
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)animation={from:{...o},to:{...o,...values},time:performance.now()}
  else{Object.assign(o,values);bound()}
 }
 function sample(){
  let [p,q]=[...touches.values()]
  if(!p)return null
  if(!q)return {...p,count:1}
  return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,len:max(10,hypot(p.x-q.x,p.y-q.y)),rotation:atan2(q.y-p.y,q.x-p.x),count:2}
 }
 // Intersect the perspective ray with the horizontal focus plane. The same point
 // stays under the finger even when the second finger changes the camera scale.
 function offset(p,v){
  let f=2*Math.tan(camera.fov*rad/2)/innerHeight
  let nx=(p.x-innerWidth/2)*f,ny=(innerHeight/2-p.y)*f
  let a=sin(v.tilt),b=cos(v.tilt),L=v.distance*a/max(.21,a-ny*b)
  let forward=L*(b+ny*a)-v.distance*b,side=nx*L
  return [cos(v.yaw)*forward-sin(v.yaw)*side,sin(v.yaw)*forward+cos(v.yaw)*side]
 }
 function anchor(old,p,now){
  let [x,z]=offset(p,old),[u,v]=offset(now,o)
  o.x=old.x+x-u;o.z=old.z+z-v;bound()
 }
 function rebase(tap=false){
  let pos=sample()
  start=pos&&{pos,old:{...o},tap,when:performance.now()}
 }
 function down(e){
  if(touches.size>=2)return
  animation=null;resetZoom=false
  touches.set(e.pointerId,{x:e.clientX,y:e.clientY,right:e.button!==0||e.shiftKey})
  if(touches.size>1)previousTap=null
  rebase(touches.size===1&&e.button===0)
 }
 function move(e){
  if(!touches.has(e.pointerId)||!start)return
  let p=touches.get(e.pointerId);p.x=e.clientX;p.y=e.clientY
  let now=sample(),{old,pos}=start,dx=now.x-pos.x,dy=now.y-pos.y
  if(hypot(dx,dy)>6)start.tap=false
  if(now.count===1){
   if(pos.right){
    o.yaw=old.yaw-dx*.006;o.tilt=old.tilt+dy*.005;bound()
   }else anchor(old,pos,now)
   return
  }
  let turn=angle(now.rotation-pos.rotation),ratio=pos.len/now.len
  let pitch=dy*1.85/min(innerHeight,650)
  // Parallel movement tilts, separation changes scale, twisting rotates the map.
  let tilting=Math.abs(dy)>Math.abs(dx)*.7&&Math.abs(dy)>8&&Math.abs(turn)<.15&&Math.abs(Math.log(ratio))<.15
  o.tilt=tilting?old.tilt+pitch:old.tilt;o.yaw=old.yaw-turn;o.distance=old.distance*ratio;bound()
  if(tilting){o.x=old.x;o.z=old.z}
  else anchor(old,pos,now)
 }
 function up(e){
  if(!touches.has(e.pointerId))return
  let t=performance.now(),pos=sample()
  if(e.type==='pointerup'&&pos.count===1&&start?.tap&&t-start.when<320){
   if(previousTap&&t-previousTap.when<340&&hypot(pos.x-previousTap.x,pos.y-previousTap.y)<28){
    let [x,z]=offset(pos,o);snap({x:o.x+x,z:o.z+z,distance:o.distance*.55},true);previousTap=null
   }else previousTap={...pos,when:t}
  }else previousTap=null
  touches.delete(e.pointerId);rebase()
 }
 function zoom(factor,p){
  animation=null;resetZoom=false
  let old={...o};o.distance*=factor;bound()
  if(p)anchor(old,p,p)
 }
 function tick(now,dt,look){
  if(animation){
   let {from,to,time}=animation,k=clamp((now-time)/290)
   k=k*k*(3-2*k)
   for(let prop of ['x','z','distance','tilt','height'])o[prop]=from[prop]+k*(to[prop]-from[prop])
   o.yaw=from.yaw+angle(to.yaw-from.yaw)*k;bound()
   if(k>=1)animation=null
  }
  let k=s.pressed,dx=Number(k.has('KeyD')||k.has('ArrowRight'))-Number(k.has('KeyA')||k.has('ArrowLeft'))
  let dz=Number(k.has('KeyW')||k.has('ArrowUp'))-Number(k.has('KeyS')||k.has('ArrowDown'))
  if(dx||dz){
   animation=null;resetZoom=false
   let m=dt*o.distance*.68
   o.x+=m*(cos(o.yaw)*dz-sin(o.yaw)*dx);o.z+=m*(sin(o.yaw)*dz+cos(o.yaw)*dx);bound()
  }
  const range=cos(o.tilt)*o.distance,eye=o.distance*sin(o.tilt)
  let x=o.x-range*cos(o.yaw),z=o.z-range*sin(o.yaw)
  let y=max(.9,1.7-eye*.02)
  if(o.height>0)y+=max(0,o.height-y)*clamp(1-hypot(o.x-o.hx,o.z-o.hz)/o.span)
  if(eye<82)y=max(y,roof(x,z)+2.3-eye,(o.height>0&&hypot(o.x-o.hx,o.z-o.hz)<.1?0:roof(o.x,o.z)*clamp((55-eye)/48)))
  camera.position.set(x,max(1.56,y+eye),z);look.set(o.x,y,o.z)
 }
 function focus(x,z,yaw,dist=98,tilt=.68,height=0,animate=false){
  snap({x,z,yaw:yaw??o.yaw,distance:dist,tilt,height,hx:x,hz:z,span:max(12,dist*.84)},animate)
 }
 return {down,move,up,zoom,tick,focus,cancel,
  mall(){focus(47.6,45.45,.837,max(47,min(112,48*innerHeight/innerWidth)),.119,14.2)},
  north(){snap({yaw:NORTH},true)},
  overview(){snap({x:1240,z:-310,yaw:NORTH,distance:size(),tilt:1.546,height:0},true);resetZoom=true},
  resize(){cancel();if(resetZoom)o.distance=size();bound()},
  active:()=>touches.size>0
 }
}
