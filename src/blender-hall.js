// The units of the GLB are metres. Its local origin is at the centre of
// the atrium. Only translation is required after Blender's Y-up export.
import * as T from 'three'
import {unpack} from './blender-assets.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import compressed from './lihualand.glb'
import pear from './pear-tree.glb'
import {flower,pearRow} from './landmark-plan.js'
import {tex} from './geom.js'

function interiors(lit){
 const t=tex(1024,256,(g,w,h)=>{
  g.fillStyle=lit?'#131116':'#213c49';g.fillRect(0,0,w,h)
  for(let i=0;i<16;i++){
   const x=i*64
   const room=lit?['#241e18','#be8a59','#765843','#ffdb98','#4a3928','#161c1d','#564332','#a78051','#dbab6c'][(i*13+Math.floor(i/3))%9]:
    ['#5e6d72','#354e57','#5e7677','#455661','#355462'][(i*7+Math.floor(i/3))%5]
   const grad=g.createLinearGradient(0,0,0,h)
   for(const [y,c] of [[0,'#0b141c'],[.22,room],[.48,room],[.89,lit?'#2e241e':'#131f22'],[1,'#0c1317']])grad.addColorStop(y,c)
   g.fillStyle=grad;g.fillRect(x,0,64,h)
   g.fillStyle=lit?'#ffefc6':'#b9c8bf';g.fillRect(x+7,42,47,3)
   if(i%5===0||i%7===1){
    g.fillStyle=lit?'#e6cb9147':'#b3c5c440';g.fillRect(x+3,62,59,84)
    g.fillStyle='#060f164d';for(let j=0;j<13;j++)g.fillRect(x+3,62+6*j,59,2)
   }
   g.fillStyle='#102025ac';g.fillRect(x,5,3,217)
   g.fillStyle='#99b0b480';g.fillRect(x+4,4,1,209)
  }
  for(const y of [18,38,188,216,236]){
   g.fillStyle='#09181ea9';g.fillRect(0,y,w,4)
   g.fillStyle='#c0b39a81';g.fillRect(0,y+4,w,1)
  }
 })
 t.flipY=false;return t
}
export function finish(m,sky,lamps){
 const name=m.name.slice(3)
 m.side=T.DoubleSide
 if(name==='LED'||name==='Brass'||name==='Wall'||name==='Skylight'){
  m.emissive.set(name==='LED'?0xffc06a:name==='Wall'?0xffe1b2:0xe9aa6c)
  lamps.push([m,{LED:5.85,Brass:.18,Wall:.59,Skylight:.065}[name]])
 }
 if(name==='Wall'){
  m.map=interiors(false);m.emissiveMap=interiors(true);m.color.set(0xb9d2d9)
 }
 const strength={Alloy:.51,Glass:.32,Wall:.64,Skylight:.47,Zinc:.32,Cap:.315,Pearl:.15,Brass:.43,Blade:.21,Bronze:.18,Frame:.15}[name]
 if(!sky||!strength)return
 const glass=name==='Wall'||name==='Skylight'||name==='Glass'
 m.customProgramCacheKey=()=>glass?'lhGlazing':'lhMetal'
 m.onBeforeCompile=shader=>{
  const u=sky.uniforms
  Object.assign(shader.uniforms,{lhSky:u.clearSky,lhGold:u.lowSun,lhSun:u.sun,lhDusk:u.dusk,lhNight:u.night,lhStrength:{value:strength}})
  shader.fragmentShader=`
   uniform sampler2D lhSky,lhGold;
   uniform vec3 lhSun;
   uniform float lhDusk,lhNight,lhStrength;
  `+shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 eye=normalize(vViewPosition);
   vec3 ref=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
   float uCloud=(atan(ref.z,ref.x)-atan(lhSun.z,lhSun.x))*.15915494+.598;
   float vCloud=.501+asin(clamp(abs(ref.y)*.88,0.,1.))*.3183099;
   vec2 uvCloud=vec2(uCloud,vCloud);
   float lod=1.+roughnessFactor*5.;
   vec3 skyColor=mix(textureLod(lhSky,uvCloud,lod).rgb*vec3(1.1,1.26,1.35),textureLod(lhGold,uvCloud,lod).rgb*vec3(1.21,.9,.72),lhDusk);
   float facing=pow(1.-abs(dot(normal,eye)),3.);
   float glint=pow(max(0.,dot(ref,lhSun)),110.);
   float horizon=smoothstep(-.18,.13,ref.y);
   vec3 reflected=mix(vec3(.039,.071,.064)+skyColor*.075,skyColor,horizon);
   reflected+=glint*mix(vec3(2.6,2.23,1.78),vec3(3.,1.52,.61),lhDusk);
   reflected=mix(reflected,vec3(.025,.039,.078),lhNight*.987);
   outgoingLight=outgoingLight*(1.-.32*lhStrength)+reflected*lhStrength*(.69+.67*facing);
   #include <opaque_fragment>`)
 }
}
async function readHall(){
 const model=await unpack(compressed)
 const batches=new Map()
 model.traverse(o=>{
  if(!o.isMesh)return
  const m=o.material
  if(!batches.has(m))batches.set(m,[])
  batches.get(m).push(o.geometry.clone().applyMatrix4(o.matrixWorld))
 })
 if(![...batches].some(([m])=>m.name==='LH_Wall'))throw Error('Missing hall glazing')
 return batches
}
async function readPears(){
 const tree=await unpack(pear),group=new T.Group(),tmp=new T.Object3D()
 group.name='Lihua_Pears'
 tree.traverse(obj=>{
  if(!obj.isMesh)return
  const m=obj.material,g=obj.geometry.clone().applyMatrix4(obj.matrixWorld)
  if(m.map){m.transparent=false;m.alphaTest=.41;m.side=T.DoubleSide;m.roughness=.94}
  const draw=new T.InstancedMesh(g,m,pearRow.length)
  draw.castShadow=draw.receiveShadow=true
  pearRow.forEach(([x,z],i)=>{
   tmp.position.set(x,.55,z);tmp.rotation.y=2.395*i
   tmp.scale.setScalar(.98+.122*Math.sin(i*3.76));tmp.updateMatrix()
   draw.setMatrixAt(i,tmp.matrix)
  })
  draw.computeBoundingSphere()
  group.add(draw)
 })
 return group
}
export function attachHall(scene,site,simple){
 const root=new T.Group(),lamps=[]
 root.name='Lihua_Blender';root.position.set(flower[0],0,flower[1])
 root.visible=false;site.add(root)
 let requested=false,ready=false,pears
 async function load(){
  const batches=await readHall()
  const sky=scene.getObjectByName('TownSky')?.material
  for(const [m,geos] of batches){
   const g=mergeGeometries(geos,false);g.computeBoundingBox()
   finish(m,sky,lamps)
   const mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.receiveShadow=true
   mesh.castShadow=!['LH_LED','LH_Joint'].includes(m.name)
   root.add(mesh)
   for(const gg of geos)gg.dispose()
  }
  ready=true
  pears=await readPears().catch(e=>console.warn('梨树模型载入失败',e))
  if(pears){pears.visible=false;site.add(pears)}
 }
 return (x,z,y,n)=>{
  const dist=Math.hypot(x-flower[0],z-flower[1])
  const close=dist<525&&y<475
  if(!requested&&dist<760&&y<750){
   requested=true
   load().catch(e=>console.warn('梨花广场沿用简化楼体',e))
  }
  if(pears)pears.visible=dist<365&&y<235
  root.visible=ready&&close;simple.visible=!root.visible
  if(root.visible)for(const [m,power] of lamps)m.emissiveIntensity=(.016+n)*power
 }
}
