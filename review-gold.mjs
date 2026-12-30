import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const errors=[],p=await b.newPage({viewport:{width:1300,height:916},offline:true})
 p.setDefaultTimeout(12000)
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text().slice(0,360));console.log(errors.at(-1))}})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test&corner')
 await p.waitForTimeout(600)
 console.log(await p.innerText('#loading'))
 await p.waitForFunction(()=>document.documentElement.dataset.ready)
 const snap=async(n,t=500)=>{await p.waitForTimeout(t);await p.screenshot({path:'work/'+n+'.jpg',quality:95})}
 console.log(await p.evaluate(()=>[sim.camera.position.toArray(),sim.s.orbit]))
 const hud=value=>p.evaluate(value=>document.querySelector('#hud').hidden=!value,value)
 await hud(false);await snap('夜景')
 const place=(x,z,yaw,distance,height,eye)=>p.evaluate(o=>Object.assign(sim.s.orbit,o),{x,z,hx:x,hz:z,yaw,distance,height,span:40,tilt:Math.asin((eye-height)/distance)})
 await place(-17.1,20.05,Math.PI*.75,32.8,10.4,2.6);await snap('全楼')
 await place(-17.1,20.05,2.89,19.2,6.6,2.5);await snap('东侧')
 await p.keyboard.press('t')
 await place(-17.1,20.05,Math.PI*.75,16.8,6.03,3.02);await snap('白天',2600)
 await place(-19.8,21.1,2.37,48,2,43);await snap('斜面')
 await hud(true)
 await p.click('#siteBtn');await snap('样板')
 await p.click('#goldBtn')
 await p.setViewportSize({width:390,height:844});await p.click('#goldBtn');await snap('手机西南角')
 assert.deepEqual(errors,[])
}finally{await b.close()}
