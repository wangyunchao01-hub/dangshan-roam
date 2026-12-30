import {chromium} from 'playwright-core'
import {pathToFileURL}from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import c from './src/compounds.json' with {type:'json'}
import d from './src/district.json' with {type:'json'}
const folder='work/'+(process.argv[3]||'courtyard')
fs.mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:1600,height:980},offline:true})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,240))})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test&free=1')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
 const shot=async(n,t=450)=>{await p.waitForTimeout(t);await p.screenshot({path:folder+'/'+n+'.jpg',quality:96})}
 const modern=!!(await p.locator('#compoundTab').count())
 if(modern){
   await p.click('#miniwrap');await p.click('#compoundTab');await shot('atlas');await p.click('#overlook')
 }
 await p.evaluate(()=>{document.querySelector('#hud').style.display='none'})
 const gate=(s,name,dist=20,offset=0,t=.15)=>{
  const [x,z,yaw]=c.gates[c.stops.find(p=>p[0]===name)[1]]
  return [s,x,z,yaw+offset,t,dist,1.7]
 }
 for(const [name,x,z,yaw,tilt,distance,height=0] of [
  gate('springDoor','春天里',20,.13,.14),
  ['spring',-1004,-807,-1.24,1.15,336,6],
  ['spring2',-1057,-764,-.395,.40,84,5],
  ['spring3',-1070,-758,-.4,.086,28,2],
  ['west',...d.gateWest.slice(0,2),d.gateWest[2]-Math.PI,.098,29,6.4],
  ['north',...d.gate.slice(0,2),Math.PI-.03,.123,31,6.2],
  gate('school','西关小学',19,.04,.17),
  ['campus',-1104,244,-1.33,.71,91,5],
  gate('unit','县医院老院区',18,-.21,.18),
  gate('eastDoor','帝景公馆',18,-.28,.14),
  ['garden',708,-693,-1.34,.91,112,6],['play',409,236,-1.51,1.41,152,4],['inner',369,168,-1.8,1.31,264,9],
  ['upper',-310,-855,-1.36,.93,320,10],
  ['clinic',-720,466,-1.32,1.07,164,2],
  ['south',-127,742,-1.79,.94,133,3],
  ['estate',-894,-185,-1.27,.876,243,4],
  ['open',236,610,-1.72,.72,427,4],
  ['old',-292,-598,2.8,.6,519,7]
 ]){
  await p.evaluate(o=>Object.assign(sim.s.orbit,{...o,hx:o.x,hz:o.z,span:o.distance}),{x,z,yaw,tilt,distance,height})
  await shot(name)
 }
 if(modern){
  await p.evaluate(()=>{document.querySelector('#hud').style.display=''})
  await p.click('#miniwrap');await p.click('#compoundTab');await p.click('#compoundPoints button:first-child');await p.click('#teleport')
  await shot('drive',1024)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
