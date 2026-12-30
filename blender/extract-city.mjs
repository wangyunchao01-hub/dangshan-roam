// Bake from the production page. No WebGL buffers or network requests are needed after capture.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {campusBlocks} from '../src/urban.js'
import {schools} from '../src/satellites.js'
import {lights} from '../src/environment.js'
const dir='work/refit/'
fs.mkdirSync(dir,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run']})
try{
 const p=await browser.newPage({offline:true,viewport:{width:640,height:420}})
 p.on('pageerror',e=>console.log(e.message.slice(0,176)))
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test&extractCity&quality=full')
 await p.waitForFunction(()=>window.sim,null,{timeout:85000})
 const stats=await p.evaluate(()=>{
  const rows={},meshes=window.bake=[]
  sim.scene.traverse(m=>{
   const key=m.userData.region
   if(!key)return
   const a=rows[key]??={}
   a[m.name]=(a[m.name]||0)+m.geometry.attributes.position.count
   meshes.push(m)
  })
  return rows
 })
 console.log(stats)
 if(process.argv.includes('--stats'))process.exitCode=0
 else{
 const meta=await p.evaluate(()=>{
  const chunks=[],images=window.images={},meta=[]
  let size=0
  for(const m of bake){
   const zone=m.userData.region,mat=m.name,g=m.geometry
   const layout=zone==='city'&&!/^(outer|facade|shops|roof|board|blockNo|lampPost|sign|marketFront|shop.+|gold.+|hao.+|jr.+|metalTile|school.+|redLetters|ht.+)$/.test(mat)
   if(layout&&!/^(build|solid|detail|jtSteel|jtOak|road|paving|ground|paint|lawn|compoundWall|districtLand|qWindows|oldTile|walk|woodwalk|pond|water)$/.test(mat))continue
   const {position,color,uv}=g.attributes
   const map=m.material.map?.image,key=zone==='trees'?'tree':mat==='campusPlate'?zone+'Plate':mat
   if(!images[key]&&map?.toDataURL)images[key]=map.toDataURL('image/png').split(',')[1]
   const indices=Uint32Array.from(g.index.array)
   meta.push({zone:layout?'layout':zone,mat,key,start:size,n:position.count,nf:indices.length/3})
   for(const attr of [position.array,color.array,uv.array,indices]){
    const bytes=new Uint8Array(attr.buffer,attr.byteOffset,attr.byteLength)
    size+=bytes.byteLength;chunks.push(bytes)
   }
  }
  let i=0;window.bin=new Uint8Array(size)
  for(const ch of chunks){bin.set(ch,i);i+=ch.length}
  return {meta,size,keys:Object.keys(images)}
 })
 fs.writeFileSync(dir+'mesh.json',JSON.stringify({...meta,lights,campusBlocks:[...campusBlocks],schools:schools.map(s=>[s.key,s.plan.buildings,s.center])}))
 console.log(meta.size,meta.meta.length,meta.keys)
 const fd=fs.openSync(dir+'mesh.bin','w')
 for(let i=0;i<meta.size;i+=4194304){
  const chunk=await p.evaluate(i=>{let s='';for(let j=i;j<Math.min(i+4194304,bin.length);j+=32768)s+=String.fromCharCode(...bin.subarray(j,j+32768));return btoa(s)},i)
  fs.writeSync(fd,Buffer.from(chunk,'base64'))
 }
 fs.closeSync(fd)
 for(const k of meta.keys)fs.writeFileSync(dir+k+'.png',Buffer.from(await p.evaluate(k=>images[k],k),'base64'))
 }
}finally{await browser.close()}
