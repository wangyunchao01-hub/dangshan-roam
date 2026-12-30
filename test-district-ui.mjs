// Exercise actual touchscreen and keyboard controls on the offline build.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import compounds from './src/compounds.json' with {type:'json'}
import district from './src/district.json' with {type:'json'}
mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const url=pathToFileURL(process.argv[2]||'work/play.html').href+'?test'
const errors=[]
try{
 for(const mobile of [true,false]){
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,offline:true,deviceScaleFactor:mobile?2:1,viewport:mobile?{width:390,height:844}:{width:1300,height:800}})
  p.setDefaultTimeout(12500)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(url)
  await p.waitForFunction(()=>!!window.sim&&document.documentElement.dataset.ready)
  const tap=async id=>p.locator(id)[mobile?'tap':'click']()
  const map=async()=>mobile?tap('#miniwrap'):p.keyboard.press('m')
  const shot=async n=>{await p.waitForTimeout(490);await p.screenshot({path:'work/'+n+'.jpg',quality:94})}
  assert.equal(await p.evaluate(()=>sim.s.free),mobile)
  if(mobile){
   await map();await tap('#districtTab')
   assert.equal(await p.locator('#districtPoints button').count(),14)
   assert.match(await p.innerText('#tour'),/全城自动巡游.*14\.26/)
   await shot('district-phone-map')
   await tap("#districtPoints button:nth-child(2)");await tap('#teleport')
   await p.waitForFunction(()=>document.querySelector('#road').innerText==='梨王阁')
   await shot('district-phone-tower')
   await map();await tap('#districtTab');await tap('#sat');await shot('district-phone-satellite')
   await tap('#basic');await tap('#tour')
  }else await p.keyboard.press('l')
  await p.waitForFunction(()=>sim.s.cruise?.city&&!sim.s.free&&sim.s.cruise.progress>0&&sim.s.speed>1)
  assert.match(await p.innerText('#trip'),/全城巡游/)
  if(mobile){
   await shot('district-phone-tour')
   await tap('#pad [data-key="KeyW"]')
  }else await p.keyboard.press('ArrowUp')
  await p.waitForFunction(()=>!sim.s.cruise&&!sim.s.free&&!sim.s.pause)
  for(const [i,expect]of [[11,'城北社区支路'],[12,'东南内环路']]){
   await map();await tap('#districtTab');await tap('#districtPoints button:nth-child('+i+')');await tap('#teleport')
   await p.waitForFunction(()=>!sim.s.pause&&!sim.s.free)
   assert.equal(await p.evaluate(()=>sim.nearest(sim.s.x,sim.s.z).road.name),expect)
  }
  await map();await tap('#districtTab');await tap('#districtPoints button:nth-child(3)');await tap('#teleport')
  await p.waitForFunction(()=>sim.s.z< -1060&&!sim.s.pause)
  await map();await tap('#placesTab');await tap('#points button:nth-child(2)');await tap('#go')
  await p.waitForFunction(()=>!document.querySelector('#nav').hidden&&document.querySelector('#dest').innerText==='隅子口')
  assert.match(await p.innerText('#remain'),/1\.\d+ km/)
  await tap('#cancel')
  // Approach from Renmin West Road. Check actual physics along the axis of
  // the opening, since placing in the usual right lane can hit a gatepost.
  const driveThrough=async([gx,gz,a],back)=>{
   const result=await p.evaluate(([gx,gz,a,back])=>{
    const v={...sim.s},err=Math.hypot(v.x-gx+back*Math.cos(a),v.z-gz+back*Math.sin(a))
    const heading=Math.cos(v.a-a)
    const keys=new Set(['KeyW']),start=v.dist
    for(let i=0;i<700&&!v.impact&&v.dist-start<back+4;i++)sim.step(v,keys,1/120)
    return {err,heading,impact:v.impact,travel:v.dist-start}
   },[gx,gz,a,back])
   assert(result.err<.02&&result.heading>.99999,JSON.stringify(result))
   assert(!result.impact&&result.travel>=back+4,JSON.stringify(result))
  }
  await map();await tap('#districtTab');await tap('#districtPoints button:nth-child(14)')
  assert.equal(await p.innerText('#selected'),'西关牌楼')
  await tap('#teleport')
  const [wx,wz,wa]=district.gateWest
  await driveThrough([wx,wz,wa-Math.PI],31)
  const openCourt=async i=>{
   await map();await tap('#compoundTab')
   assert.equal(await p.locator('#compoundPoints button').count(),compounds.stops.length)
   await tap('#compoundPoints button:nth-child('+(i+1)+')')
   assert.equal(await p.innerText('#selected'),compounds.stops[i][0])
  }
  await openCourt(0)
  await tap('#overlook')
  const [,,cx,cz]=compounds.stops[0]
  await p.waitForFunction(([x,z])=>sim.s.free&&!sim.s.pause&&Math.hypot(sim.s.orbit.x-x,sim.s.orbit.z-z)<1,[cx,cz])
  for(const i of mobile?[0]:compounds.stops.keys()){
   await openCourt(i);await tap('#teleport')
   await p.waitForFunction(()=>!sim.s.free&&!sim.s.walk&&!sim.s.pause)
   await driveThrough(compounds.gates[compounds.stops[i][1]],6)
  }
  if(mobile){
   await p.setViewportSize({width:844,height:390})
   const last=compounds.stops.length-1
   await openCourt(last);await tap('#teleport')
   await driveThrough(compounds.gates[compounds.stops[last][1]],6)
   await map();await tap('#districtTab');await tap('#districtPoints button:nth-child(1)');await tap('#teleport')
   await p.waitForFunction(()=>sim.s.z< -580&&sim.s.z> -610)
   await shot('district-phone-gate')
   await map();await tap('#districtTab');await tap('#tour')
  }else await p.keyboard.press('l')
  await p.waitForFunction(()=>sim.s.cruise?.city&&sim.s.speed>1)
  await tap('#trip')
  assert(await p.evaluate(()=>!sim.s.cruise&&sim.s.speed===0))
  console.log(mobile?'手机触控横竖屏':'桌面键盘','全城巡游、接管、停车、梨都路返回隅子口导航通过')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
