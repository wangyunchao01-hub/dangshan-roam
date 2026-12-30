import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try {
 const p=await b.newPage({viewport:{width:1360,height:900},offline:true}),errors=[]
 p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,520))})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',e=>{if(e.url().startsWith('http'))errors.push(e.url())})
 const game=pathToFileURL(process.argv[2]||'work/play.html').href
 const snap=async n=>{await p.waitForTimeout(640);await p.screenshot({path:'work/'+n+'.jpg',quality:95})}
 const click=id=>p.click('#'+id,{timeout:7000})
 const hud=value=>p.evaluate(value=>document.querySelector('#hud').hidden=!value,value)
 const wait=()=>p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:15000})
 await p.goto(game);await wait();await snap('紫薇公馆全景')
 await p.goto(game+'?test&ziwei');await wait()
 await click('surveyBtn');assert.match(await p.innerText('#picked'),/紫薇公馆/)
 await click('changes');await snap('紫薇公馆校准');await click('changes')
 await click('driveSite');await snap('紫薇公馆驶入')
 assert(await p.evaluate(()=>!sim.s.free&&!sim.s.walk&&Math.abs(sim.s.x+253)<2))
 await p.keyboard.press('k');await click('walkSite');await snap('紫薇公馆南岸')
 assert(await p.evaluate(()=>sim.s.walk&&Math.abs(sim.s.x+462)<2))
 await p.keyboard.press('k');await click('focusNorth');await click('focusZiwei');await click('go3');await snap('紫薇公馆楼间')
 await p.setViewportSize({width:390,height:844});await click('ziweiBtn');await snap('紫薇公馆手机')
 await click('surveyBtn');await snap('紫薇公馆手机校准')
 assert.deepEqual(errors,[])
 console.log('紫薇公馆离线检查通过')
}finally{await b.close()}
