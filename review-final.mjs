import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const errors=[],p=await b.newPage({viewport:{width:1480,height:1050},offline:true})
 p.setDefaultTimeout(18000)
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 await p.goto(pathToFileURL('work/facade.html').href)
 await p.waitForFunction(()=>document.body.dataset.ready)
 await p.locator('canvas').screenshot({path:'work/正立面.jpg',quality:97})
 await p.click('#light');await p.locator('canvas').screenshot({path:'work/日光.jpg',quality:94})
 for(const ang of [32,-32,0]){
  await p.locator('#angle').fill(String(ang))
  await p.waitForTimeout(90)
 }
 await p.click('#axis');assert.equal(await p.innerText('#read'),'东北正面')
 await p.goto(pathToFileURL('work/play.html').href)
 await p.waitForFunction(()=>document.documentElement.dataset.ready)
 await p.click('#surveyBtn');assert.match(await p.innerText('#picked'),/东北 45°/)
 await p.screenshot({path:'work/朝向.jpg',quality:93})
 await p.click('#focusSite')
 await p.fill('#addr','67');await p.press('#addr','Enter')
 assert.match(await p.innerText('#picked'),/含外挑净距/)
 await p.click('#go3')
 await p.click('#goldBtn')
 for(let width of [390,320]){
  await p.setViewportSize({width,height:844})
  const ok=await p.evaluate(()=>Array.from(document.querySelectorAll('#exploreBar button')).every(b=>{let r=b.getBoundingClientRect();return r.left>=0&&r.right<innerWidth&&b.contains(document.elementFromPoint(r.x+r.width*.5,r.y+r.height*.5))}))
  console.log(width,ok)
  assert(ok)
 }
 await p.goto(pathToFileURL('work/play.html').href+'?test&site')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
 await p.setViewportSize({width:1280,height:760})
 await p.evaluate(()=>{
 const v=sim.s.orbit
 document.querySelector('#hud').hidden=true
 Object.assign(v,{x:803.972,z:-819.3,hx:803.972,hz:-819.3,distance:6.35,height:2.75,tilt:.028,yaw:1.828,span:40})
 })
 await p.waitForTimeout(700)
 await p.screenshot({path:'work/单元.jpg',quality:96})
 assert.deepEqual(errors,[])
 console.log('All pass')
}finally{await b.close()}
