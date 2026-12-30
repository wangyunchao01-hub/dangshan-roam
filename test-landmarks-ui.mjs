import {chromium} from 'playwright-core'
import fs from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {scenes} from './src/landmark-plan.js'
const [file='work/play.html',out='work/landmarks']=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
try{
 for(const mobile of [false,true]){
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1376,height:832}})
  p.on('pageerror',e=>{console.log(e.stack.slice(0,360));errors.push(e.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY|沿用简化楼体|梨树模型载入失败/.test(m.text())){errors.push(m.text().slice(0,480));if(errors.length<3)console.log(errors.at(-1))}})
  const tick=(n=4)=>p.evaluate(k=>new Promise(ok=>{const f=()=>k--?requestAnimationFrame(f):ok();f()}),n)
  const snap=async name=>{await tick();await p.screenshot({path:out+'/'+(mobile?'phone-':'')+name+'.jpg',quality:94})}
  const click=q=>p.locator(q)[mobile?'tap':'click']({timeout:17000})
  await p.goto(pathToFileURL(file).href+'?test&spot=1&choose')
  await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:50000})
  await click('[data-ride=car]');await click('#jt-open');await snap('menu')
  await click('#landmarks button:first-child')
  for(const [i,[n,[x,z]]] of scenes.entries()){
   await tick()
   console.log(n,await p.evaluate(()=>[sim.s.orbit.x,sim.s.orbit.z,sim.camera.position.y]))
   assert(await p.evaluate(([x,z])=>sim.s.free&&Math.abs(sim.s.orbit.x-x)<1&&Math.abs(sim.s.orbit.z-z)<1,[x,z]))
   if(i<5){
    const name=['Lihua','NorthGate','Liwang','Wanda','SouthStation'][i]
    await p.waitForFunction(k=>sim.scene.getObjectByName(k+'_Blender')?.visible,name,{timeout:18500})
    const stats=await p.evaluate(k=>{
     const near=sim.scene.getObjectByName(k+'_Blender')
     return [sim.scene.getObjectByName(k+'_Distant').visible,near.children.length,near.children.reduce((a,m)=>a+m.geometry.index.count/3,0)]
    },name)
    assert(!stats[0]&&stats[1]>5&&stats[2]>8000)
    console.log(name,stats)
   }
   await snap('shot'+i)
   if(!mobile){
    await p.keyboard.press('v');await snap('view'+i);await p.keyboard.press('v')
   }
   await click('#sightActions button:last-child')
  }
  await tick()
  await click('#sightActions button:first-child');await tick()
  assert(await p.evaluate(()=>sim.s.walk&&sim.s.z< -1400));await snap('foot')
  await click('#alumni')
  await p.waitForFunction(()=>sim.s.orbit.distance>4000);await snap('overview')
  await click('#overviewRoute button:text-is("梨花广场")')
  await tick()
  if(!mobile){
   for(let j=0;j<2;j++){
    await p.keyboard.press('t');await p.waitForTimeout(1900);await tick(8);await p.keyboard.press('v')
    await snap('light'+j);await p.keyboard.press('v')
   }
   await p.keyboard.press('t')
  }
  await click('#sightActions button:nth-child(2)');await tick();await snap('drive')
  assert(await p.evaluate(()=>!sim.s.walk&&!sim.s.free&&sim.s.z< -1620))
  await p.evaluate(()=>document.querySelector('#jt-places button').click())
  await click('#miniwrap');await snap('map')
  await click('#where');await p.waitForFunction(()=>sim.s.orbit.distance>4000)
  await click('#overviewRoute button:text-is("梨花广场")')
  await click('#sightActions button:nth-child(3)');await tick(6);await snap('guide')
  assert(await p.locator('#nav').isVisible())
  await click('#miniwrap')
  assert.match(await p.innerText('#stationInfo'),/梨花广场/)
  await snap('navmap')
  await click('#where');await p.waitForFunction(()=>sim.s.orbit.distance>4000)
  await click('#overviewRoute button:text-is("梨花广场")')
  await click('#sightActions button:nth-child(4)')
  await tick()
  assert(await p.evaluate(()=>sim.s.cruise?.second==='square'&&sim.s.x<0))
  await click('#trip')
  await click('#jt-open')
  await click('#landmarks button:first-child');await click('#sightActions button:nth-child(4)');await tick()
  assert(await p.evaluate(()=>sim.s.cruise?.second==='square'&&sim.s.x<0))
  if(!mobile){
   const result=await p.evaluate(()=>{
    const {s,step}=sim,keys=new Set(),start=s.dist
    for(let j=0;j<42000&&s.cruise;j++)step(s,keys,1/120)
    s.cam=s.a
    return [s.completed,s.dist-start,s.impact,s.x,s.z]
   })
   console.log('到达梨花广场',result)
   assert.equal(result[0],'squareDone')
   assert(result[1]>3030&&result[1]<3060&&!result[2])
   await tick(16);await snap('arrival')
   await p.keyboard.press('f');await tick()
   assert(await p.evaluate(()=>sim.s.walk&&sim.s.a>1.5&&sim.s.a<1.9))
   await snap('arrival-foot')
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
