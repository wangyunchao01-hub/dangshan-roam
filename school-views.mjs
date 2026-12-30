import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import {schools} from './src/satellites.js'
const dir='work/school/shots'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const p=await b.newPage({viewport:{width:+process.env.WIDTH||1440,height:+process.env.HEIGHT||900},offline:true})
 p.on('pageerror',e=>{console.error(e.stack?.slice(0,600));process.exitCode=1})
 p.on('console',e=>{if(e.type()==='error'||e.text().startsWith('perf'))console.log(e.text().slice(0,250))})
 await p.goto(pathToFileURL('work/play.html').href+'?test&free=1')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:45000})
 await p.evaluate(()=>{document.querySelector('#hud').style.display='none'})
 for(const school of schools){
  for(let [i,site] of [{name:'全景',view:school.overview},...school.spots].entries()){
   const id=school.key+i
   if(process.argv[2]&&!process.argv.slice(2).includes(id))continue
   const [x,z,yaw,distance,tilt,height]=site.view
   await p.evaluate(o=>{Object.assign(sim.s.orbit,{...o,hx:o.x,hz:o.z,span:o.distance});sim.s.sunset=o.sunset},{x,z,yaw,tilt,distance,height,sunset:!!process.env.SUNSET})
   await p.waitForTimeout(process.env.SUNSET&&i===0?2400:530)
   await p.screenshot({path:dir+'/'+id+'.jpg',quality:95})
   console.log(id,site.name)
  }
 }
}finally{await b.close()}
