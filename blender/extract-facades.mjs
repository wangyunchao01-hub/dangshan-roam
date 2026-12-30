// Evaluate the actual town builders, including original UVs, vertex colours
// and the canvas atlases. Keep these reproducible inputs outside the release.
import {build} from 'esbuild'
import {chromium} from 'playwright-core'
import fs from 'node:fs'
const folder='work/blendcheck'
fs.mkdirSync(folder,{recursive:true})
const bundle=await build({stdin:{contents:`
import {begin,finish} from './src/geom.js'
import {paifang,paifangMaterials} from './src/paifang.js'
import {pavilion,pavilionMaterials} from './src/pavilion.js'
import {wanda,mallMaterials} from './src/wanda.js'
import {buildStation,materials} from './src/landmark-build.js'
import {stationPoint} from './src/landmark-plan.js'
import district from './src/district.json'
const [x,z,a]=district.bld.find(b=>b[2]==='pavilion')[3]
const jobs={
 NorthGate:[district.gate,()=>paifang(...district.gate)],
 Liwang:[[x-3.3*Math.cos(a),z-3.3*Math.sin(a),a],()=>pavilion(x,z,a)],
 Wanda:[[49,47,0],wanda],SouthStation:[[...stationPoint(0,0),.738],()=>buildStation(true)]}
window.readSite=name=>{
 const [origin,build]=jobs[name]
 begin({});build()
 let groups
 finish(null,gs=>{groups=Array.from(gs.values());gs.clear()})
 return JSON.stringify({origin,groups})
}
const mats={...paifangMaterials(),...pavilionMaterials(),...mallMaterials(),...materials()}
window.maps=Object.fromEntries(Object.entries(mats).filter(([k,m])=>m.map?.image?.toDataURL).map(([k,m])=>[k,m.map.image.toDataURL().split(',')[1]]))
`,resolveDir:process.cwd()},bundle:true,write:false,format:'iife',define:{__CITY_EDITION__:'true',__JT_PREVIEW__:'false'},loader:{'.glb':'binary','.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}})
const browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const page=await browser.newPage({offline:true})
 page.on('pageerror',e=>console.log(e.message.slice(0,200)))
 await page.addScriptTag({content:bundle.outputFiles[0].text})
 for(const key of ['NorthGate','Liwang','Wanda','SouthStation']){
  const json=await page.evaluate(key=>window.readSite(key),key)
  fs.writeFileSync(folder+'/'+key+'.json',json)
  console.log(key,json.length,[...new Set(JSON.parse(json).groups.map(g=>g.m))])
 }
 for(const [m,data] of Object.entries(await page.evaluate(()=>window.maps)))fs.writeFileSync(folder+'/'+m+'.png',Buffer.from(data,'base64'))
}finally{await browser.close()}
