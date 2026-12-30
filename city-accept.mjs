// Offline walkthrough of the exact standalone HTML. No server required.
import assert from 'node:assert/strict'
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import {schools} from './src/satellites.js'
const [file='work/play.html',dir='work/city-check']=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
try{
 for(const mobile of [false,true]){
  const p=await b.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  p.setDefaultTimeout(15000)
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,256))})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|行人模型未载入|GL_OUT_OF_MEMORY/.test(m.text())){errors.push(m.text().slice(0,1240));if(errors.length<4)console.log(errors.at(-1))}})
  const tick=async(n=3)=>p.evaluate(n=>new Promise(resolve=>{const waiter=()=>n--?requestAnimationFrame(waiter):resolve();waiter()}),n)
  const shot=async name=>p.screenshot({path:dir+'/'+name+'.jpg',quality:92})
  const hit=async selector=>p.locator(selector)[mobile?'tap':'click']()
  const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready&&window.sim?.scene?.isScene,null,{timeout:50000})
  await p.goto(pathToFileURL(file).href+'?test&spot=1')
  await ready();await tick(16)
  assert.equal(await p.locator('#jt-places button').count(),25)
  assert.deepEqual((await p.locator('#jt-places button').allTextContents()).slice(-9),['一小','四中','五中','实小','西关小学','六中','古城小学','砀师附小','三小'])
  await shot(mobile?'phone':'default')
  await hit('#jt-open')
  await shot(mobile?'phoneMenu':'menu')
  await hit('#jt-open')
  for(const i of mobile?[2,5,8,9,10,14,15,16,17,18,19,20,21,22,23,24,25]:Array.from({length:25},(_,k)=>k+1)){
   if(!mobile&&i<=10)await p.keyboard.press(String(i%10))
   else {await hit('#jt-open');await hit('#jt-places button:nth-child('+i+')')}
   await tick(12)
   const stats=await p.evaluate(()=>{
    let trees=0,actors=0,traffic=0,parked=0,grasses=0
    sim.scene.traverseVisible(o=>{
     if(o.isInstancedMesh&&o.name.startsWith('树木 · 砀山'))trees+=o.count
     if(o.isInstancedMesh&&o.name.startsWith('砀山 · 草簇'))grasses+=o.count
     if(o.isSkinnedMesh)actors++
     if(o.parent?.name==='砀山 · 城区车流')traffic++
     if(o.name.startsWith('近景停车')&&o.name.endsWith(' · 0'))parked+=o.count
    })
    const {s}=sim
    return {trees,actors,traffic,parked,grasses,walk:s.walk,where:document.querySelector('#road').textContent}
   })
   assert.ok(stats.trees>0,'trees '+i)
   assert.equal(stats.walk,[2,3,4,5,6,9,10,11,15,16,17,18,19,20,21,22,23,24,25].includes(i))
   if(i>=17){
    const site=schools[i-13]
    assert(await p.evaluate(([x,z])=>Math.hypot(sim.s.x-x,sim.s.z-z)<.4,site.spots[0].walk))
   }
   if(!mobile&&[1,7,8,12,13,14].includes(i))assert(stats.traffic>0,'traffic '+i)
   if(!mobile&&[2,3,4,5,6,9,10].includes(i))assert(stats.actors>0,'people '+i)
   console.log(mobile?'mobile':'desktop',i,JSON.stringify(stats))
   await shot((mobile?'m':'s')+i)
  }
  if(mobile){
   await p.setViewportSize({width:844,height:390})
   await hit('#jt-open');await shot('wideMenu');await hit('#jt-times button:nth-child(2)')
   await hit('#jt-open');await hit('#jt-quality');await p.waitForURL(/quality=high/)
   await ready();await tick(8);await shot('wide')
   assert.equal(await p.locator('#jt-open span').textContent(),'日落')
   assert.match(await p.locator('#jt-quality').textContent(),/^高清/)
  }else{
   for(const [i,slot,f] of [[3,1,'west'],[11,1,'oldtown'],[4,2,'river'],[1,2,'night'],[10,2,'gate'],[9,1,'school']]){
    await hit('#jt-open');await hit('#jt-places button:nth-child('+i+')')
    await hit('#jt-open');await hit('#jt-times button:nth-child('+(slot+1)+')')
    await p.waitForTimeout(1680);await shot(f)
   }
   // Both Dangshan High sites have a pond. Verify the dry campuses separately.
   for(const site of schools.filter(s=>s.extension)){
    const [x,z]=site.center
    await p.evaluate(([x,z])=>Object.assign(sim.s,{x,z}),[x,z])
    await tick(5)
    assert(await p.evaluate(()=>sim.scene.getObjectByName('环城河 · 风波与岸影').position.y<0))
   }
   const ponds=schools.filter(s=>s.key==='new'||s.key==='old')
   assert.equal(ponds.length,2)
   for(const [i,site] of ponds.entries()){
    const [x,z,a]=site.plan.spots[4].walk
    await p.evaluate(([x,z,a])=>Object.assign(sim.s,{x,z,a,cam:a,pitch:-.12}),[x,z,a])
    await tick(10);await shot('pond'+i)
    assert(await p.evaluate(()=>sim.scene.getObjectByName('环城河 · 风波与岸影').position.y>0))
   }
   await p.keyboard.press('1');await tick()
   assert(await p.evaluate(()=>sim.scene.getObjectByName('环城河 · 风波与岸影').position.y<0))
   await p.keyboard.down('w');await p.waitForTimeout(740);await p.keyboard.up('w')
   assert(await p.evaluate(()=>sim.s.speed>.2))
   await p.keyboard.press('f');await tick();assert(await p.evaluate(()=>sim.s.walk))
   await p.keyboard.press('f');await tick();assert(await p.evaluate(()=>!sim.s.walk))
  }
  await p.close()
  assert.deepEqual(errors,[])
 }
 console.log('All visits, touch, time of day, water planes, car and pedestrian checks passed.')
}finally{await b.close()}
