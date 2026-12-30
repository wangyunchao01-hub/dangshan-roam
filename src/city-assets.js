import * as T from 'three'
import {jtLite} from './jt-mode.js'
import districts from './districts.dsm'
import streets from './streets.dsm'
async function inflate(bytes){
 return new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
}
// Keep the original draw groups and collision geometry. The live vertex arrays
// get their positions and linear tints from the matching Blender mesh.
async function install(scene){
 const targets=[]
 scene.traverse(o=>{
  const region=o.userData.region
  if(!region)return
  if(region==='city'&&!/^(outer|facade|shops|roof|board|blockNo|lampPost|sign|marketFront|shop.+|gold.+|hao.+|jr.+|metalTile|school.+|redLetters|ht.+)$/.test(o.name))return
  targets.push(o)
 })
 const b=await inflate(districts),dv=new DataView(b)
 let pos=0
 function uint(){const n=dv.getUint32(pos,true);pos+=4;return n}
 if(uint()!==0x44534d31||uint()!==targets.length)throw Error('Blender 网格批次不符 '+targets.length)
 const jobs=targets.map(o=>{
  const geo=o.geometry,n=uint(),nf=uint()
  if(n!==geo.attributes.position.count||nf*3!==geo.index.count)throw Error('Blender 拓扑不符 '+o.userData.region+'/'+o.name)
  const xyz=new Float32Array(b,pos,n*3);pos+=n*12
  const tint=new Uint16Array(b,pos,n*3);pos+=n*6+(n%2)*2
  if(Math.abs(xyz[0]-geo.attributes.position.getX(0))>1)throw Error('Blender 顺序不符 '+o.name)
  return {o,geo,xyz,tint}
 })
 if(pos!==b.byteLength)throw Error('Blender 数据长度异常')
 for(const {geo,o,xyz,tint} of jobs){
  const {position,color}=geo.attributes
  position.array.set(xyz)
  for(let i=0;i<tint.length;i++)color.array[i]=tint[i]/8192
  position.needsUpdate=color.needsUpdate=true
  if(o.userData.region==='trees')geo.computeBoundingSphere()
  o.userData.cityBlender=true
 }
 scene.userData.districts=targets.length
}
async function props(scene){
 const doc=JSON.parse(new TextDecoder().decode(await inflate(streets)))
 const group=new T.Group()
 group.name='Blender · 街区构件'
 const types=[],block=72,mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.63,metalness:.14})
 for(const [key,{title,p,c,idx,at,r}] of Object.entries(doc)){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3))
  g.setAttribute('color',new T.Float32BufferAttribute(c.flat(),3))
  g.setIndex(idx.flat())
  const flat=g.toNonIndexed();flat.computeVertexNormals()
  const tiles=new Map(),range=r*(jtLite?.64:1)
  for(const v of at){
   const [x,z]=v,k=Math.floor(x/block)*10000+Math.floor(z/block)
   if(!tiles.has(k))tiles.set(k,[])
   tiles.get(k).push(v)
  }
  const mesh=new T.InstancedMesh(flat,mat,at.length)
  mesh.name=title;mesh.frustumCulled=false;mesh.receiveShadow=true
  mesh.userData.library=key
  mesh.castShadow=!jtLite&&['arcade','balcony','canopy0','canopy1','canopy2','plant','fin'].includes(key)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.count=0;group.add(mesh)
  types.push({mesh,tiles,range})
 }
 scene.add(group)
 let lastX=Infinity,lastZ=Infinity,lastH=Infinity
 const m=new T.Matrix4(),scale=new T.Vector3()
 return (x,z,y)=>{
  if(Math.abs(lastX-x)+Math.abs(lastZ-z)+Math.abs(lastH-y)<1.65)return
  lastX=x;lastZ=z;lastH=y
  for(const {mesh,tiles,range} of types){
   mesh.count=0
   if(y<range+54){
    for(let i=Math.floor((x-range)/block);i<=Math.floor((x+range)/block);i++)
     for(let j=Math.floor((z-range)/block);j<=Math.floor((z+range)/block);j++){
      const list=tiles.get(i*10000+j)
      if(list)for(const [X,Z,a,H,w,d,h] of list){
       if((X-x)**2+(Z-z)**2+Math.max(0,y-H-8)**2>range**2)continue
       m.makeRotationY(-a).scale(scale.set(w,h,d)).setPosition(X,H,Z)
       mesh.setMatrixAt(mesh.count++,m)
      }
     }
   }
   mesh.visible=mesh.count>0
   if(mesh.visible){
    const v=mesh.instanceMatrix
    v.clearUpdateRanges();v.addUpdateRange(0,mesh.count*16);v.needsUpdate=true
   }
  }
 }
}
export function cityAssets(scene){
 if(new URLSearchParams(location.search).has('extractCity'))return
 let draw
 Promise.all([install(scene),props(scene)]).then(([,fn])=>{draw=fn;scene.userData.cityReady=true}).catch(e=>{
  scene.userData.cityError=String(e);console.error(e)
 })
 return (...args)=>draw?.(...args)
}
