// Capture only the authored car geometry. Canvas-based plates and the
// dynamic cube map remain live in Three.js and are regenerated on start.
import {createCar} from '../src/car.js'
import fs from 'node:fs'
globalThis.document={createElement(){return {getContext(){return new Proxy({
 createImageData:(x,y)=>({data:new Uint8Array(x*y*4)}),createLinearGradient:()=>({addColorStop(){}})
},{get:(target,k)=>target[k]??(()=>{})})}}}}
const car=createCar().group
const meshes=[]
car.updateMatrixWorld(true)
car.traverse(o=>{
 if(!o.isMesh||o.material.map)return
 const g=o.geometry,m=o.material
 const name=o.parent===car.children[0]?'Body':'Running'
 const matrix=o.matrixWorld.toArray()
 const a=g.attributes
 const d={part:name,id:meshes.length,matrix,shininess:m.shininess,
  p:Array.from(a.position.array),n:Array.from(a.normal.array),c:a.color&&Array.from(a.color.array),i:g.index&&Array.from(g.index.array)}
 console.log(d.id,name,d.p.length/3,d.shininess,m.reflectivity,m.color.getHexString())
 meshes.push(d)
})
fs.mkdirSync('work/blendcheck',{recursive:true})
fs.writeFileSync('work/blendcheck/car.json',JSON.stringify(meshes))
