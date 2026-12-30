import {authorGait,fitClothing} from './jt-gait.js'
// LOD1, 8,999 triangles per actor. Embedded so the file:// app works offline.
// Textures were transcoded from KTX2 to JPEG, meshopt data decompressed,
// and only the walk and idle clips retained. See jt-people-sources.md.
import {wen,jin} from './market-plan.js'
import {move} from './geom.js'
import {underLamps} from './jt-fill.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone} from 'three/addons/utils/SkeletonUtils.js'
import walker from './jt-people-casual-walker.glb'
import hiker from './jt-people-hiker.glb'
import elder from './jt-people-dog-walker.glb'
import {jtWeight,jtLite,cityWide} from './jt-mode.js'

const styles=[
  [0x8096a3,0xa9503b,0x647666,0x516586,0x8e8988,0x66585b],
  [0x267081,0x8b4147,0x475977,0x487766,0x876945,0x624869],
  [0x47523c,0x3e4855,0x50393a,0x674932,0x47433d,0x3f5555],
]
const TAU=Math.PI*2, reach=jtLite?26:64, capacity=jtLite?4:16
const clamp=x=>Math.max(0,Math.min(1,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))

// Limit the tint to the original clothing swatch. Skin, footwear and facial
// features keep their original textures and the same lighting as the park.
function clothes(base,kind,tint){
  const mat=base.clone()
  mat.roughness=.88
  mat.onBeforeCompile=shader=>{
    underLamps(shader)
    shader.uniforms.jtCoat={value:tint}
    shader.uniforms.jtOutfit={value:kind}
    shader.fragmentShader='uniform vec3 jtCoat; uniform float jtOutfit;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      {
        vec3 d=diffuseColor.rgb;
        float l=dot(d,vec3(.213,.715,.072));
        float m=max(max(d.r,d.g),d.b)-min(min(d.r,d.g),d.b);
        float grey=(1.-smoothstep(.025,.061,m))*smoothstep(.036,.10,l)*(1.-smoothstep(.36,.60,l));
        float blue=smoothstep(.008,.055,d.b-d.r)*smoothstep(.01,.046,d.g-d.r);
        float olive=smoothstep(.001,.01,d.g-d.r)*smoothstep(.002,.014,d.r-d.b);
        float mask=jtOutfit<.5?grey:jtOutfit<1.5?blue:olive;
        float gain=jtOutfit<.5?5.35:jtOutfit<1.5?10.2:23.;
        diffuseColor.rgb=mix(d,jtCoat*l*gain,mask*.94);
      }
    `)
  }
  return mat
}

// Probe actual skinned sole vertices, not the animated ankle. Five longitudinal
// samples per shoe keep both heel strike and toe-off on the boardwalk.
const pos=new T.Vector3()
function soleSamples(mesh){
  const feet=[[],[]]
  for(let i=0;i<mesh.geometry.attributes.position.count;i++){
    mesh.getVertexPosition(i,pos).applyMatrix4(mesh.matrixWorld)
    if(pos.y<.08) feet[Number(pos.x>0)].push([i,pos.x,pos.y,pos.z])
  }
  const probes=[]
  for(const f of feet){
    const z=f.map(p=>p[3]),lo=Math.min(...z),span=Math.max(...z)-lo
    for(let j=0;j<5;j++){
      let low=Infinity,best
      for(const [i,,h,d] of f){
        if(Math.min(4,Math.floor(5*(d-lo)/span))!==j||h>=low)continue
        low=h;best=i
      }
      if(best!==undefined)probes.push(best)
    }
  }
  if(probes.length<4)throw Error('No sole samples for '+mesh.name)
  return probes
}

function makeActor(template,kind,group){
  const rig=clone(template.scene)
  const mesh=rig.getObjectByProperty('isSkinnedMesh',true)
  mesh.castShadow=mesh.receiveShadow=true
  mesh.frustumCulled=false
  const coat=new T.Color()
  mesh.material=clothes(mesh.material,kind,coat)
  const mixer=new T.AnimationMixer(rig)
  const setup=name=>{
    const clip=T.AnimationClip.findByName(template.animations,name)
    const action=mixer.clipAction(clip).play()
    action.paused=true
    return action
  }
  const walk=setup('walk'),idle=setup('idle'),head=rig.getObjectByName('head')
  rig.name='嘉泰广场行人 · '+mesh.name
  group.add(rig)
  return {rig,mesh,walk,idle,mixer,coat,head,probes:template.probes}
}

export function parkWalkers(parent){
  const group=new T.Group(),assets=[walker,hiker,elder],models=[],pools=[[],[],[]],used=[0,0,0]
  group.name=cityWide?'砀山 · 骨骼行人':'嘉泰广场 · 骨骼行人'
  parent.add(group)
  // Two soft contact patches, centred under the weight-bearing region
  // of each sole. Their area and strength shrink as the shoe clears the path.
  const c=document.createElement('canvas')
  c.width=c.height=64
  const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,0,32,32,32)
  for(const [r,alpha] of [[0,.7],[.42,.54],[.72,.17],[1,0]])g.addColorStop(r,'rgba(21,16,11,'+alpha+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,64,64)
  const mat=new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
  const patches=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),mat,capacity*2)
  patches.frustumCulled=false;patches.count=0;patches.name='嘉泰广场 · 脚下接触阴影'
  parent.add(patches)
  const patch=new T.Matrix4(),sole=[new T.Vector3(),new T.Vector3()],sum=[0,0]
  let started=false,total=0
  function load(){
    started=true
    const loader=new GLTFLoader()
    assets.forEach((bytes,k)=>{
      const data=bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:bytes.slice().buffer
      loader.parseAsync(data,'').then(gltf=>{
        fitClothing(gltf.scene.getObjectByProperty('isSkinnedMesh',true),k)
        gltf.animations=authorGait(gltf.scene,k)
        gltf.scene.updateMatrixWorld(true)
        gltf.probes=soleSamples(gltf.scene.getObjectByProperty('isSkinnedMesh',true))
        models[k]=gltf
      }).catch(e=>console.warn('行人模型未载入，沿用轻量行人',e))
    })
  }
  const sellers=[wen,jin].flatMap(site=>site.stalls.map(({x,z,i,a},k)=>{
    const [u,v]=move(x,z,a,0,site===wen?-.12:.46)
    return {x:u,z:v,jtLook:k+3*i,jtYaw:-a,jtPhase:0,gaze:k*.72,rate:0,size:.96+.017*(k%5),ground:site===wen?.135:.09}
  }))
  function start(x,z,time){
    if(!started&&jtWeight(x,z)>0)load()
    total=0
    used.fill(0);patches.count=0
    if(!cityWide)return
    const near=sellers.filter(p=>(p.distSq=(x-p.x)**2+(z-p.z)**2)<44**2)
    for(const p of near.sort((a,b)=>a.distSq-b.distSq).slice(0,jtLite?2:8))draw(p,p.ground,time)
  }
  function draw(a,ground,clock){
    if(a.bike||a.distSq>reach*reach||total>=capacity||jtWeight(a.x,a.z)<.18)return false
    const seed=a.jtLook,kind=seed%3
    if(!models[kind])return false
    const pool=pools[kind],idx=used[kind]++
    const person=pool[idx]??(pool[idx]=makeActor(models[kind],kind,group))
    const {rig,mesh,walk,idle,mixer,coat,probes}=person
    total++
    const size=a.size,spread=.89+.015*(seed%7)
    const walking=ease((a.rate-.055)/.54)
    coat.setHex(styles[kind][Math.floor(seed/3)%6])
    rig.visible=true
    rig.position.set(a.x,ground,a.z)
    rig.rotation.y=a.jtYaw??Math.atan2(a.fx,a.fz)
    rig.scale.set(size*spread,size,size)
    walk.time=a.jtPhase
    idle.time=((clock*.87+a.gaze)%5)
    walk.setEffectiveWeight(walking)
    idle.setEffectiveWeight(1-walking)
    if(person.lastLook)person.head.rotateY(-person.lastLook)
    mixer.update(0)
    // Small independent changes of gaze. Remove before resampling a pooled rig.
    const look=.092*Math.sin(clock*.92+a.gaze*7)+.027*Math.sin(clock*1.73+a.gaze)
    person.head.rotateY(look);person.lastLook=look
    rig.updateMatrixWorld(true)
    let bottom=Infinity
    sum.fill(0);sole[0].set(0,0,0);sole[1].set(0,0,0)
    for(let i=0;i<probes.length;i++){
      mesh.getVertexPosition(probes[i],pos).applyMatrix4(mesh.matrixWorld)
      bottom=Math.min(bottom,pos.y)
      const side=+(i>=probes.length/2),w=1/(.02+Math.max(0,pos.y-ground))
      sum[side]+=w
      sole[side].addScaledVector(pos,w)
    }
    if(a.distSq<29*29)for(const [index,foot] of sole.entries()){
      foot.multiplyScalar(1/sum[index])
      const weight=1-ease((foot.y-bottom)/.098)
      if(weight<.04)continue
      patch.makeRotationY(rig.rotation.y).scale(pos.set(.23*size*weight,1,.41*size*weight))
      patch.setPosition(foot.x,ground+.004,foot.z)
      patches.setMatrixAt(patches.count++,patch)
    }
    rig.position.y+=ground-bottom+.001
    return true
  }
  function finish(){
    for(let k=0;k<3;k++){
      for(let i=used[k];i<pools[k].length;i++)pools[k][i].rig.visible=false
    }
    group.visible=total>0
    patches.visible=patches.count>0
    if(patches.visible)patches.instanceMatrix.needsUpdate=true
  }
  return {start,draw,finish}
}

export function parkIdentity(actors){
  // Nearby walkers have different leads, garments and strides. Keep the base
  // generator's seed and actor order intact for the rest of the world.
  const groups=new Map()
  actors.forEach((a,i)=>{
    a.jtLook=i*7+Math.floor(i/18)*3
    a.jtPhase=a.phase/TAU
    if(a.path.park&&jtWeight(a.x,a.z)>.18){
      let group=groups.get(a.path)
      if(!group)groups.set(a.path,group=[])
      group.push(a)
      if(a.path.half>=1.2||a.path.street){
        const fraction=a.travel/(2*(a.run+a.turn))
        a.radius=a.path.street==='小区'?.225:a.path.street?.37:.46;a.turn=Math.PI*a.radius
        a.travel=fraction*2*(a.run+a.turn)
      }
    }
  })
  // Avoid identical silhouettes passing each other at the same station.
  for(const group of groups.values()){
    const lead=group[0].jtLook
    group.sort((a,b)=>Math.abs(a.travel-a.run)-Math.abs(b.travel-b.run))
    group.forEach((a,i)=>{a.jtLook=lead+i*5})
  }
  // Keep the faster lane brisk without pushing a short actor into a run.
  for(const a of actors)if(!a.bike&&a.path.points.some(p=>jtWeight(p.x,p.z)>.1)){
    a.jtLocal=true
    const gait=a.jtLook%3
    const cap=[1.35,1.30,1.215][gait]*a.size
    a.speed=Math.min(a.speed,cap*(.962+.06*Math.sin(a.gaze*7)))
  }
}
