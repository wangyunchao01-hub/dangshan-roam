import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {flower,petals} from './src/landmark-plan.js'
const [file='work/play.html',out='work/blendcheck',quick]=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
try{
 for(const mobile of quick?[false]:[false,true]){
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,240))})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'||/沿用旧版车身|沿用简化|GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text())){errors.push(m.text().slice(0,637));if(errors.length<3)console.log(errors.at(-1))}})
  const tick=(n=4)=>p.evaluate(k=>new Promise(ok=>{const f=()=>k--?requestAnimationFrame(f):ok();f()}),n)
  const snap=async name=>{await tick();await p.screenshot({path:out+'/'+(mobile?'phone-':'')+name+'.jpg',quality:96})}
  const click=q=>p.locator(q)[mobile?'tap':'click']({timeout:18500})
  await p.goto(pathToFileURL(file).href+'?test&spot=1&choose')
  await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:50000})
  await click('[data-ride=car]');await click('#jt-open');await click('#landmarks button:first-child')
  await p.waitForFunction(()=>sim.scene.getObjectByName('Lihua_Blender')?.visible,null,{timeout:27000})
  const stats=await p.evaluate(tips=>{
   const root=sim.scene.getObjectByName('Lihua_Blender'),parts=root.children
   const min=tips.map(([x,z])=>{let d=1000
    for(const m of parts){
     const v=m.geometry.attributes.position
     for(let i=0;i<v.count;i++)d=Math.min(d,Math.hypot(x-v.getX(i),z-v.getZ(i)))
    }return d})
   return [parts.length,parts.reduce((n,m)=>n+m.geometry.index.count/3,0),root.position.toArray(),min,sim.scene.getObjectByName('Lihua_Distant').visible,parts.map(m=>m.name)]
  },petals.map(({a,l})=>[l*Math.cos(a),l*Math.sin(a)]))
  console.log(mobile,stats.slice(0,5))
  assert(stats[0]<=20&&stats[1]>50000&&stats[1]<200000&&stats[3].every(k=>k<1.2)&&!stats[4])
  assert.deepEqual(stats[2],[flower[0],0,flower[1]])
  assert(await p.evaluate(()=>sim.car.group.children[0].userData.blender===true))
  await p.waitForFunction(()=>sim.scene.getObjectByName('Lihua_Pears')?.visible)
  assert.deepEqual(await p.evaluate(()=>sim.scene.getObjectByName('Lihua_Pears').children.map(c=>c.count)),[12,12])
  await snap('shot')
  if(!mobile){
   await p.keyboard.press('v');await snap('day')
   const view=async(x,z,yaw,distance,tilt,height)=>p.evaluate(v=>Object.assign(sim.s.orbit,v),{x,z,yaw,distance,tilt,height,hx:x,hz:z})
   await view(...flower,-2.12,248,.88,5);await snap('roof')
   await view(...flower,1.69,84,.013,7);await snap('north')
   await view(1382,-1341,-1.84,44,.135,8);await snap('corner')
   await p.evaluate(()=>sim.s.focusLandmark(0))
   for(let j=0;j<2;j++){await p.keyboard.press('t');await p.waitForTimeout(1800);await tick(10);await snap(['sunset','night'][j])}
   await p.keyboard.press('v')
  }
  await click('#sightActions button:first-child');await tick();await snap('walk')
  assert(await p.evaluate(()=>sim.s.walk&&sim.s.z< -1400))
  await click('#alumni');await p.waitForFunction(()=>sim.s.orbit.distance>4000);await tick()
  assert(await p.evaluate(()=>!sim.scene.getObjectByName('Lihua_Blender').visible&&sim.scene.getObjectByName('Lihua_Distant').visible))
  await click('#overviewRoute button:text-is("梨花广场")');await tick()
  assert(await p.evaluate(()=>sim.scene.getObjectByName('Lihua_Blender').visible&&!sim.scene.getObjectByName('Lihua_Distant').visible))
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
