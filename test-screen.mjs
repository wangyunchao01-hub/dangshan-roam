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
 await p.goto(game+'?test&corner')
 await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:12000})
 const texture=()=>p.evaluate(()=>{const m=sim.scene.getObjectByName('goldScreen').material;return [m.name,m.userData.flightTime.value]})
 const first=await texture()
 assert.equal(first[0],'砀山人会飞')
 await p.evaluate(()=>{document.querySelector('#hud').hidden=true})
 const snap=async(n,t=660)=>{await p.waitForTimeout(t);await p.screenshot({path:'work/'+n+'.jpg',quality:96})}
 await snap('夜景')
 await p.evaluate(()=>Object.assign(sim.s.orbit,{height:10.95,distance:9.4,tilt:.115}))
 await snap('屏幕近景')
 const second=await texture()
 assert(second[1]>first[1]);console.log(first,second)
 await p.evaluate(()=>Object.assign(sim.s.orbit,{height:6.03,distance:16.8,tilt:Math.asin(-3.01/16.8)}))
 await p.keyboard.press('t');await snap('白天',2900)
 await p.evaluate(()=>{document.querySelector('#hud').hidden=false})
 await p.setViewportSize({width:390,height:844});await p.click('#goldBtn');await snap('手机')
 await p.click('#siteBtn');await p.click('#goldBtn')
 assert.deepEqual(errors,[])
 console.log('offline rendering ok')
}finally{await b.close()}
