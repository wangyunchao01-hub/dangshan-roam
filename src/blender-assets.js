// Unpack bundled binary data in memory. Never make a request from file://.
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import touring from './touring.glb'
export async function unpack(data){
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))
 const gltf=await new GLTFLoader().parseAsync(await new Response(stream).arrayBuffer(),'')
 gltf.scene.updateMatrixWorld(true)
 return gltf.scene
}
export async function attachCar(car){
 // Reuse the live material instances. The reflection probe, suspension,
 // steering, tyres and brake circuits keep their original bindings.
 const body=car.group.children[0],slots=body.children.filter(m=>Number.isInteger(m.userData.coachwork))
 if(slots.length!==6)throw Error('车身部件不匹配')
 const batches=slots.map(()=>[]),scene=await unpack(touring)
 scene.traverse(m=>{
  if(!m.isMesh)return
  const {slot}=m.userData
  const geo=m.geometry.clone().applyMatrix4(m.matrixWorld)
  if(!geo.attributes.color||!geo.attributes.normal||!batches[slot])throw Error(m.name)
  batches[slot].push(geo)
 })
 const next=batches.map((gs,i)=>{
  if(!gs.length)throw Error('Missing coachwork '+i)
  const geo=gs.length===1?gs[0]:mergeGeometries(gs)
  geo.computeBoundingBox()
  if(!geo.boundingBox.min.toArray().concat(geo.boundingBox.max.toArray()).every(Number.isFinite))throw Error('Invalid car bounds')
  return geo
 })
 if(next[0].boundingBox.max.z-next[0].boundingBox.min.z<4.9)throw Error('Bad scale')
 for(const mesh of slots){
  const g=mesh.geometry
  mesh.geometry=next[mesh.userData.coachwork]
  g.dispose()
 }
 body.userData.blender=true
}
