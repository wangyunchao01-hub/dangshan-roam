import {chromium} from 'playwright-core'
import {pathToFileURL}from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {S9T} from './src/vehicle.js'
const folder='work/model'
fs.mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 for(let mobile of [true,false]){
  const page=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1520,height:912},offline:true,hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.7:1})
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
  const log=async(n)=>{await page.waitForTimeout(660);await page.screenshot({path:folder+'/'+(mobile?'mobile-':'desktop-')+n+'.jpg',quality:95})}
  await page.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test')
  await page.waitForFunction(()=>document.documentElement.dataset.ready&&window.sim)
  const tap=async id=>page.locator(id)[mobile?'tap':'click']()
  const wheels=await page.evaluate(()=>{
   const {car}=sim
   let before=car.wheels.map(w=>w.tyre.rotation.x)
   car.update(6,.17,true,0,.02)
   return car.wheels.map(({pivot,tyre,front},i)=>[pivot.position.x,pivot.position.z,pivot.rotation.y,front,tyre.rotation.x-before[i]])
  })
  assert.equal(wheels.length,4)
  for(let [x,z,a,front,delta] of wheels){
   assert.equal(Math.abs(x)*2,front?S9T.frontTrack:S9T.rearTrack)
   assert.equal(z,front?S9T.frontAxle:S9T.frontAxle+S9T.wheelbase)
   assert.equal(a,front?.17:0)
   assert(Math.abs(delta+.12/S9T.tyreRadius)<1e-6)
  }
  if(!mobile)await tap('#freeBtn')
  const select=async()=>{await tap('#miniwrap');await tap('#districtTab');await tap('#districtPoints button:nth-child(13)');assert.equal(await page.innerText('#selected'),'北关牌楼')}
  await select();await log('map');await tap('#teleport')
  await page.waitForFunction(()=>!sim.s.pause&&Math.hypot(sim.s.orbit.x+69,sim.s.orbit.z+686.963)<.1)
  await log('entry')
  await tap('#freeBtn');await select();await tap('#teleport')
  await page.waitForFunction(()=>!sim.s.pause&&!sim.s.walk&&!sim.s.free&&sim.s.x< -26&&sim.s.x>-33)
  await log('car')
  const [x,z,a]=await page.evaluate(()=>[sim.s.x,sim.s.z,sim.s.a])
  assert(Math.abs(a-3.11)<.01)
  const result=await page.evaluate(()=>{
    const {s,step}=sim
    const keys=new Set(['KeyW'])
    for(let k=0;k<840&&s.x>-84&&!s.impact;k++)step(s,keys,.0075)
    s.speed=0
    return [s.x,s.impact]
  })
  assert(result[0]<-83&&!result[1],JSON.stringify(result))
  console.log(mobile?'手机触屏模拟':'电脑',x,z,a,'车轮运动、地图入口及穿过牌楼通过')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
