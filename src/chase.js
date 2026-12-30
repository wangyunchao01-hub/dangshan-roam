import {S9T} from './vehicle.js'
// A vehicle-relative boom: orbit angles survive steering, throttle and cruise.
// Only pointers captured by the WebGL canvas contribute to the camera gesture.
import {cast} from './physics.js'
import {abs,atan2,clamp,cos,hypot,max,min,sin} from './geom.js'
export const THIRD=4
const wrap=a=>atan2(sin(a),cos(a))
const elevation=.265
export function thirdPerson(s,camera,mask=()=>{}){
 const fingers=new Map()
 let anchor=null,yaw=0,pitch=elevation,scale=1,radius=0,lift=0
 function cancel(){fingers.clear();anchor=null}
 function reset(animate=false){
  cancel()
  s.view=s.pitch=0;s.zoom=1
  if(!animate){yaw=0;pitch=elevation;scale=1;radius=lift=0}
 }
 function sample(){
  let [a,b]=fingers.values()
  if(!a)return null
  if(!b)return {...a,yaw:s.view,pitch:s.pitch}
  return {gap:max(10,hypot(b.x-a.x,b.y-a.y)),zoom:s.zoom}
 }
 function down(e){
  if(fingers.size>=2)return
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
  anchor=sample()
 }
 function move(e){
  const p=fingers.get(e.pointerId)
  if(!p||!anchor)return
  p.x=e.clientX;p.y=e.clientY
  if(fingers.size===2){
   s.zoom=clamp(anchor.zoom*anchor.gap/sample().gap,.56,4.6)
  }else{
   s.view=wrap(anchor.yaw-(p.x-anchor.x)*(s.touch?.009:.0058))
   s.pitch=clamp(anchor.pitch+(p.y-anchor.y)*(s.touch?.006:.004),-.335,1.21)
  }
 }
 function up(e){if(fingers.delete(e.pointerId))anchor=sample()}
 function zoom(k){s.zoom=clamp(s.zoom*k,.56,4.6)}
 function tick(look,dt,y,shake){
  if(!fingers.size)s.view=wrap(s.view+dt*2.04*(Number(s.pressed.has('KeyE'))-Number(s.pressed.has('KeyQ'))))
  // Smooth user input, but do not spring back unless the player asks.
  let t=1-Math.exp(-dt*19)
  yaw=wrap(yaw+wrap(s.view-yaw)*t)
  pitch+=(elevation+s.pitch-pitch)*t
  scale+=(s.zoom-scale)*(1-Math.exp(-dt*11))
  const heading=s.cam+yaw,dx=cos(heading),dz=sin(heading),pivot=1.16+y
  // On a phone in portrait orientation, leave enough horizontal space
  // for the long side of the vehicle as the camera orbits around it.
  const side=abs(sin(heading-s.a)),aspect=camera.aspect
  const fit=max(5.15,(1.6+(S9T.length/2-1.12)*side)/(.52*aspect)+1.22)
  const wanted=max(fit,scale*(9.15+max(0,1-aspect)*3.5)+min(1.5,.06*abs(s.speed)))
  let phi=max(pitch,Math.asin(-.62/wanted))
  const eye=camera.position
  const place=(r,a)=>eye.set(s.x-dx*r*cos(a),pivot+r*sin(a),s.z-dz*r*cos(a))
  place(wanted,phi)
  const blocked=cast(s.x,s.z,pivot,eye)
  let reach=blocked?max(.12,hypot(eye.x-s.x,eye.z-s.z)-.64):wanted*cos(phi)
  // Pull the boom in before a building. In a tight alley raise it so the
  // driver never ends up inside the vehicle. Ease back out as space returns.
  const extra=reach<fit*cos(phi)?Math.acos(clamp(reach/fit))-phi:0
  lift=max(extra,lift*Math.exp(-dt*6))
  phi=min(1.555,phi+lift)
  const clear=max(fit,min(wanted,reach/cos(phi)))
  radius=radius?min(clear,radius+(clear-radius)*(1-Math.exp(-dt*8))):clear
  place(radius,phi)
  // A second wall may enter the line of sight during the damped return.
  if(cast(s.x,s.z,pivot,eye)){
   const h=hypot(eye.x-s.x,eye.z-s.z)
   radius=max(fit,min(radius,h/cos(phi)))
   phi=max(phi,Math.acos(clamp(h/radius)))
   place(radius,phi)
  }
  eye.y+=shake*.5
  // Offset the centre of attention towards the horizon while driving.
  // Keep the car centred when viewing from above or examining it up close.
  const room=.143*clamp((radius-4.9)/3.75)*cos(phi)*clamp(.4+cos(yaw)*.6,.35,1)
  mask(radius,Math.tan(room)/(2*Math.tan(camera.fov*Math.PI/360)))
  look.set(eye.x+dx*cos(phi-room),eye.y-sin(phi-room),eye.z+dz*cos(phi-room))
 }
 return {down,move,up,zoom,tick,cancel,reset}
}

// Fade only instanced street trees between the camera and vehicle. Keep the
// original breeze, depth pass and shadows. Use a fixed screen pattern so the
// foliage does not flicker when parked. No new render targets or passes.
export function treeSightline(scene,canvas){
 const mask={value:new Float32Array(4)},processed=new Set()
 scene.traverse(mesh=>{
  const m=mesh.material
  if(!mesh.isInstancedMesh||!mesh.name.startsWith('树木 · ')||processed.has(m))return
  processed.add(m)
  const prior=m.onBeforeCompile
  m.onBeforeCompile=function(shader,renderer){
   prior.call(this,shader,renderer)
   shader.uniforms.vehicleMask=mask
   shader.fragmentShader='uniform vec4 vehicleMask;\n'+shader.fragmentShader.replace('#include <alphatest_fragment>',`
    #include <alphatest_fragment>
    if(vehicleMask.w>0. && gl_FragCoord.w*vehicleMask.w>1.){
      float r=length((gl_FragCoord.xy-vehicleMask.xy)/vehicleMask.z);
      float noise=fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));
      if(r<.94+noise*.45)discard;
    }
   `)
  }
 })
 return (radius=0,offset=0)=>{
  const m=mask.value
  m[0]=canvas.width*.5
  m[1]=canvas.height*(.5-offset)
  m[2]=canvas.height*clamp(3.05/max(radius,1),.095,.465)
  m[3]=max(0,radius-.87)
 }
}
