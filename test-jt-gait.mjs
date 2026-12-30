// Test the shipped skinned meshes without a GL context. Omit only image
// loading in this temporary in-memory copy, retaining the actual skin weights.
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import * as T from 'three'
import {authorGait,fitClothing,strideFor} from './src/jt-gait.js'
const names=['casual-walker','hiker','dog-walker']
const span=a=>Math.max(...a)-Math.min(...a)
for(const [k,name] of names.entries()){
 const bytes=fs.readFileSync('src/jt-people-'+name+'.glb'),end=20+bytes.readUInt32LE(12)
 const json=JSON.parse(bytes.toString('utf8',20,end))
 json.materials=json.materials.map(()=>({}))
 delete json.images;delete json.textures
 bytes.fill(32,20,end);bytes.write(JSON.stringify(json),20)
 const {scene,animations}=await new GLTFLoader().parseAsync(new Uint8Array(bytes).buffer,'')
 const mesh=scene.getObjectByProperty('isSkinnedMesh',true),P=new T.Vector3()
 const snapshot=animations.flatMap(c=>c.tracks.map(t=>t.values.slice()))
 fitClothing(mesh,k)
 const [walk,idle]=authorGait(scene,k)
 assert.deepEqual(animations.flatMap(c=>c.tracks.map(t=>t.values)),snapshot)
 const soles=[]
 for(let i=0;i<mesh.geometry.attributes.position.count;i++)if(mesh.getVertexPosition(i,P).y<.09)soles.push(i)
 const mix=new T.AnimationMixer(scene)
 const a=mix.clipAction(walk).play(),b=mix.clipAction(idle).play()
 a.paused=b.paused=true
 const stride=strideFor({jtLook:k,size:1})
 const heights=[],plant=[],wrist=[],zHead=[],support=[]
 const point=key=>scene.getObjectByName(key).getWorldPosition(new T.Vector3())
 for(let i=0;i<=180;i++){
  const t=i/120,w=T.MathUtils.clamp(1-(t-1)*4,0,1)
  a.time=t%1;b.time=t*.87
  a.setEffectiveWeight(w);b.setEffectiveWeight(1-w)
  mix.update(0);scene.updateMatrixWorld(true)
  const y=Math.min(...soles.map(j=>mesh.getVertexPosition(j,P).y))
  assert.ok(mesh.skeleton.bones.every(q=>Math.abs(q.scale.y-1)<1e-5))
  const head=point('head')
  heights.push(head.y-y)
  if(t<=1){
   support.push(y)
   wrist.push(point('hand_L').z)
   zHead.push(head.z)
   if(t>.12&&t<.38)plant.push(point('foot_L').z+t*stride)
   if(i===0)assert.ok(point('hand_L').z<0&&point('foot_L').z>0)
   if(i===60)assert.ok(point('hand_L').z>0&&point('foot_L').z<0)
  }
 }
 assert.ok(span(heights)<.074,name+' changes stature on stopping')
 assert.ok(span(plant)<.007,name+' slips in flat support')
 assert.ok(Math.min(...wrist)<-.13&&Math.max(...wrist)>.16)
 assert.ok(Math.max(...support.map(Math.abs))<.014)
 assert.ok(span(zHead)<.05)
 console.log(name,'height range, ankle slip, wrist excursion (mm)',...[heights,plant,wrist].map(x=>Math.round(span(x)*1000)))
}
