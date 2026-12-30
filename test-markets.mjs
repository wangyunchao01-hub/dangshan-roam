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
 await p.click('[data-ride=car]')
 const shot=async(name,v)=>{
  if(v){
   const [x,z,yaw,distance,tilt,height]=v
   await p.evaluate(o=>Object.assign(sim.s.orbit,o),{x,z,yaw,distance,tilt,height,hx:x,hz:z})
  }
  await tick(5)
  assert(await p.evaluate(()=>sim.scene.getObjectByName(sim.s.sight[0])?.visible),name+' 片区被剔除')
  console.log(name)
  await p.screenshot({path:out+'/'+name+'.jpg',quality:95})
 }
 for(const [i,name] of [[6,'文化街小吃街'],[7,'金悦城夜市']]){
  await p.click('#jt-open')
  await p.click('#landmarks button:text-is("'+name+'")')
  await tick(38)
  assert(await p.evaluate(n=>sim.s.sight[0]===n&&sim.s.sunset&&sim.s.night===(n==='金悦城夜市'),name))
  await p.keyboard.press('v')
  if(i===6){
   await shot('文化街')
   await shot('餐车',[-141.46,29,2.279,7,.092,1.55])
   await shot('摊位',[-130,46,.686,7,.112,1.68])
   await shot('沿街',[-134.38,71,1.525,24,.154,2.06])
  }else{
   await shot('金悦城')
   await shot('灯串',[2729,-1097,-1.468,15,.057,1.53])
   await shot('夜市入口',[2730,-1062,-1.57,24,.072,3.24])
   await shot('夜市全景',[2730,-1123,-1.153,162,.609,4.5])
   await shot('西广场',[2682,-1199,-1.36,28,.081,1.96])
   await shot('西广场俯瞰',[2687,-1193,-.25,86,.691,3])
   await shot('夜宵',[2737.5,-1114,-.684,8,.162,1.61])
  }
  await p.keyboard.press('v')
  await p.click('#sightActions button:first-child')
  await tick()
  assert(await p.evaluate(i=>sim.s.walk&&!sim.s.free&&Math.abs(sim.s.x-(i===7?2730:-138))<3,i))
 }
 for(const i of [6,7]){
  await p.keyboard.press('m')
  await p.click('#worldTab')
  await p.click('#campuses button[data-place="'+i+'"]')
  await tick(4)
  assert(await p.evaluate(i=>sim.s.free&&sim.s.sight[0]===(i===6?'文化街小吃街':'金悦城夜市'),i))
  await p.click('#sightActions button:nth-child(3)')
  await tick()
  assert.match(await p.innerText('#dest'),i===6?/文化街/:/金悦城/)
  await p.click('#cancel')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
