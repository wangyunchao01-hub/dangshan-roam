import {placeOnRoad} from './arches.js'
import * as T from 'three'
import {cityTraffic} from './city-traffic.js'
import {trafficModel} from './jt-traffic.js'
import {cityWide,jtWeight,jtLite} from './jt-mode.js'
import {createAuto} from './jt-autos.js'

const palette=[0xf1f0e9,0x224457,0x1d262c,0x678585,0xb9c4c4,0xe9edec,0x30688b,0x97332f,0xf1f1f1]
export const jtBeams=Array.from({length:5},()=>new T.Vector4(-900,900,1,0))

// Refresh the most recent scene reflection one face at a time, with shadows
// and the planar water pass reused/disabled while rendering the cube.
function environment(scene,renderer,car){
 const target=new T.WebGLCubeRenderTarget(128,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
 renderer.initRenderTarget(target)
 const cube=new T.CubeCamera(.65,12000,target)
 cube.coordinateSystem=renderer.coordinateSystem;cube.updateCoordinateSystem()
 const river=scene.getObjectByName('环城河 · 风波与岸影')
 const mats=new Map()
 car.group.traverse(o=>{if(o.material?.envMap)mats.set(o.material,o.material.envMap)})
 // Use a slightly blurred reflection for brushed silver. Keep a sharper
 // view of the sky on the windows and preserve their incidence shader.
 for(const material of mats.keys()){
  const original=material.onBeforeCompile,key=material.customProgramCacheKey()
  const blur=material.shininess===82?'2.65':material.transparent?'1.35':'1.65'
  material.customProgramCacheKey=()=>key+'-jt-reflection-'+blur
  material.onBeforeCompile=function(shader,renderer){
   original.call(this,shader,renderer)
   const block=T.ShaderChunk.envmap_fragment.replace(/textureCube\( envMap, (.*) \);/, 'textureLod( envMap, $1, '+blur+' );')
   shader.fragmentShader=shader.fragmentShader.replace('#include <envmap_fragment>',block)
  }
 }
 let active=false,face=0,skip=0,px=Infinity,pz=Infinity,phase=-1
 function enable(value){
  if(active===value)return
  for(const [mat,original]of mats){mat.envMap=value?target.texture:original;mat.needsUpdate=true}
  active=value
 }
 return (s,dusk,night,low)=>{
  if(s.free||s.walk||!car.group.visible||!jtWeight(s.x,s.z)){enable(false);face=0;return}
  if(Math.hypot(s.x-px,s.z-pz)>50){enable(false);face=0}
  if(active){
   if(skip++%(low?3:Math.abs(s.speed)>6?1:2))return
   if(face%6===0&&Math.hypot(s.x-px,s.z-pz)<.46&&Math.abs(phase-dusk-night)<.09)return
  }
  const auto=renderer.shadowMap.autoUpdate,requested=renderer.shadowMap.needsUpdate
  renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
  car.group.visible=false;river.visible=false
  if(face%6===0){
   px=s.x;pz=s.z;phase=dusk+night
   cube.position.set(px,1.31,pz);cube.updateMatrixWorld(true)
  }
  try{
   const i=face++%6
   target.texture.generateMipmaps=i===5
   renderer.setRenderTarget(target,i)
   renderer.render(scene,cube.children[i])
  }finally{
   renderer.setRenderTarget(null)
   renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=requested
   car.group.visible=river.visible=true
  }
  if(face>=6)enable(true)
 }
}
export function motorPool(scene,renderer,car,s){
 const fleet=cityWide?cityTraffic():trafficModel(),probe=jtLite?null:environment(scene,renderer,car)
 const parent=new T.Group();parent.name=cityWide?'砀山 · 城区车流':'宴嬉路 · 双向车流';scene.add(parent)
 s.trafficBlocked=fleet.blocks
 const pool=[[],[],[]]
 let i=0
 for(const v of fleet.cars){
  v.index=i++;v.kind=v.index%6===1?2:v.index%3===0?1:0
 }
 return (dt,dusk,night,low)=>{
  fleet.advance(s,dt)
  const cam=s.free?s.orbit:s
  let lit=[]
  const candidates=[]
  for(const v of fleet.cars){
   const dist=(v.x-cam.x)**2+(v.z-cam.z)**2
   if(dist<(jtLite?108:175)**2&&fleet.inView(v))candidates.push([Math.sqrt(dist),v])
   else if(v.mesh){v.mesh.group.visible=false;pool[v.kind].push(v.mesh);v.mesh=null}
  }
  for(const [dist,v] of candidates){
   if(!v.mesh){
    const color=palette[(v.index*7+1)%palette.length]
    v.mesh=pool[v.kind].pop()
    if(v.mesh)v.mesh.assign(color,v.index)
    else{v.mesh=createAuto(v.kind,color,v.index);parent.add(v.mesh.group)}
   }
   const o=v.mesh.group
   o.visible=true;o.position.set(v.x,.014+placeOnRoad(o,v.x,v.z,v.a),v.z)
   v.mesh.update(v.speed,v.braking,.32*dusk+.68*night,dt)
   if(dist<100)lit.push([dist,v])
  }
  lit.sort((a,b)=>a[0]-b[0])
  jtBeams.forEach((u,k)=>{
   if(k>=lit.length)u.set(-900,900,1,0)
   else{const v=lit[k][1];u.set(v.x,v.z,v.dx,v.dz)}
  })
  probe?.(s,dusk,night,low)
 }
}
