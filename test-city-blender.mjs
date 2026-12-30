import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {schools} from './src/satellites.js'
const [file='work/play.html',out='work/refit']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
try{
 const p=await browser.newPage({offline:true,viewport:{width:1500,height:916}})
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,173))})
 p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text())){errors.push(m.text().slice(0,199));console.log(errors.at(-1))}})
 const tick=(n=4)=>p.evaluate(k=>new Promise(ok=>{const f=()=>k--?requestAnimationFrame(f):ok();f()}),n)
 await p.goto(pathToFileURL(file).href+'?test&spot=1&choose')
 await p.waitForFunction(()=>window.sim&&(sim.scene.userData.cityReady||sim.scene.userData.cityError),null,{timeout:68000})
 const result=await p.evaluate(()=>{
  const counts={}
  sim.scene.traverse(o=>{if(o.userData.cityBlender)counts[o.userData.region]=(counts[o.userData.region]||0)+1})
  return [counts,sim.scene.userData.cityError]
 })
 console.log(result)
 assert(!result[1])
 for(const id of ['city','trees','bridges','wenhua','jinyue',...schools.map(a=>a.key)])assert(result[0][id])
 await p.click('[data-ride=car]');await p.evaluate(()=>sim.s.focusLandmark(0))
 await p.waitForTimeout(1300);await p.keyboard.press('v')
 const shot=async(name,[x,z,yaw,distance,tilt,height])=>{
  await p.evaluate(v=>{sim.s.sight=null;sim.s.free=true;Object.assign(sim.s.orbit,v)},{x,z,yaw,distance,tilt,height,hx:x,hz:z})
  await tick(6)
  console.log(name,await p.evaluate(()=>sim.scene.getObjectByName('Blender · 街区构件').children.reduce((s,o)=>s+o.count,0)))
  await p.screenshot({path:out+'/'+name+'.jpg',quality:95})
 }
 await shot('82-嘉泰广场',[55,-579,-1.93,76,.29,5])
 await shot('83-北关桥',[-24,-326,-2.94,35,.19,1.38])
 await shot('84-沿街',[-79,-1,-.045,31,.138,4.45])
 for(const s of schools){
  const [x,z,a,d,t,h]=s.spots[0].view
  await shot(s.name,[x,z,a,d+(s.inTown?0:s.extension?6:13),t+(s.inTown?0:s.extension?.027:.153),h])
  if(s.extension){
   await shot(s.name+'全景',s.overview)
   await shot(s.name+'校内',s.spots[s.key==='third'?1:s.key==='gucheng'?3:2].view)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
