import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {schools} from './src/satellites.js'
const dir=process.argv[3]||'work/connected-school'
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 for(const [kind,width,height] of [['desk',1360,844],['phone',390,844],['wide',844,390]]){
  const mobile=kind!=='desk'
  const p=await b.newPage({isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,viewport:{width,height},offline:true})
  p.setDefaultTimeout(10500)
  p.on('pageerror',e=>{console.log('ERROR',e.stack.slice(0,500));errors.push(e.message)})
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
  const click=async s=>p.locator(s)[mobile?'tap':'click']()
  const shot=async name=>{await p.waitForTimeout(330);await p.screenshot({path:dir+'/'+kind+'-'+name+'.jpg',quality:92})}
  await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test')
  await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:45000})
  await p.waitForFunction(()=>sim.scene.userData.cityReady||sim.scene.userData.cityError,null,{timeout:48000})
  assert(await p.evaluate(()=>sim.scene.userData.cityReady&&sim.scene.getObjectByName('Blender · 街区构件').children.length>=16))
  await shot('home')
  await click('#miniwrap')
  await shot('map')
  await click('#where');await shot('where');await click('#miniwrap')
  for(let [j,site] of schools.entries()){
   await click('#campuses button:nth-child('+(j+1)+')')
   assert.equal(await p.locator('#schoolPoints button').count(),site.spots.length)
   await click('#sat');await shot('sat'+j);await click('#basic')
   await click('#visit')
   await p.waitForFunction(x=>sim.s.free&&Math.abs(sim.s.orbit.x-x)<.1,site.spots[0].view[0])
   await shot('gate'+j)
   await click('#miniwrap')
   assert(await p.locator('#visit').isVisible())
   await click('#drive')
   await p.waitForFunction(x=>!sim.s.free&&!sim.s.walk&&Math.abs(sim.s.x-x)<.1,site.street.drive[0])
   await shot('drive'+j)
   if(!mobile){
    await p.keyboard.down('w');await p.waitForTimeout(860);await p.keyboard.up('w')
    assert(await p.evaluate(([x,z,a])=>(sim.s.x-x)*Math.cos(a)+(sim.s.z-z)*Math.sin(a)>.3,site.street.drive))
   }
   await click('#miniwrap')
   for(let i of (mobile?[0,2]:site.spots.map((q,i)=>i))){
    await click('#schoolPoints button:nth-child('+(i+1)+')');await click('#foot')
    await p.waitForFunction(x=>!sim.s.free&&sim.s.walk&&Math.abs(sim.s.x-x)<.1,site.spots[i].walk[0])
    if(i===0)await shot('foot'+j)
    await click('#miniwrap')
   }
   await click('#fly');await shot('aerial'+j)
   await click('#miniwrap')
   await click('#toCity')
   await p.waitForFunction(()=>!sim.s.free&&!sim.s.walk&&Math.abs(sim.s.x+40)<1)
   await click('#miniwrap')
   await click('#worldTab')
  }
  console.log(kind,'passed')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
