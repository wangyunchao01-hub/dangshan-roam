import {gzipSync} from 'node:zlib'
import {build} from 'esbuild'
import fs from 'node:fs'
const city=!process.argv.includes('--jiatai')&&!process.argv.includes('--classic')
let walks=[]
if(city){
 const {parkedCollisions}=await import('./src/physics.js')
 const {addParked}=await import('./src/parked.js')
 const {bakeWalks}=await import('./src/city-walks.js')
 parkedCollisions(addParked({add(){}}))
 walks=bakeWalks()
}
const packModels={name:'pack-blender',setup(api){
 api.onLoad({filter:/[.]dsm$/},({path})=>({contents:gzipSync(fs.readFileSync(path),{level:8}),loader:'binary'}))
 api.onLoad({filter:/(lihualand|touring|pear-tree|northgate|liwang|wanda|southstation)[.]glb$/},({path})=>({contents:gzipSync(fs.readFileSync(path),{level:9}),loader:'binary'}))
}}
const result=await build({plugins:[packModels],entryPoints:['src/main.js'],bundle:true,write:false,minify:true,format:'iife',target:'es2022',define:{__CITY_WALKS__:JSON.stringify(walks),__CITY_EDITION__:String(city),__JT_PREVIEW__:String(process.argv.includes('--jiatai'))},loader:{'.png':'dataurl','.jpg':'dataurl','.webp':'dataurl','.mp3':'binary','.glb':'binary'},legalComments:'inline'})
const str=fs.readFileSync('src/index.html','utf8').replace('/*css*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*bundle*/',()=>result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')).replace('THREE_LICENSE',()=>fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8'))
fs.writeFileSync(process.argv[2]||'work/play.html',str)
console.log('HTML',Buffer.byteLength(str))
