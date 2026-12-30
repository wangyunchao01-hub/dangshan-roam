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
 await p.goto(game);await wait();await snap('起点')
 await p.goto(game+'?test&water');await wait()
 await p.evaluate(()=>{document.getElementById('hud').hidden=true;Object.assign(sim.s.orbit,{x:410.5,z:235,tilt:.87,yaw:-1.22,distance:86,height:0})})
 await snap('球场');await hud(true)
 await p.goto(game+'?test&water');await wait()
 for(const n of ['南','北']){
  if(n==='北')await click('waterBtn')
  await hud(false);await snap(n+'区');await hud(true)
  await click('surveyBtn');assert.match(await p.innerText('#picked'),new RegExp(n+'区'));await snap(n+'区校准')
  await click('changes');await snap(n+'区旧版对照');await click('changes')
  await click('driveSite');await snap(n+'区驾车')
  const pos=await p.evaluate(()=>[sim.s.x,sim.s.z,sim.s.free,sim.s.walk]);console.log(n,pos)
  assert(Math.abs(pos[0]-(n==='南'?399:245))<2&&!pos[2]&&!pos[3])
  await p.keyboard.press('k');await click('replay')
 }
 await p.keyboard.press('k');await click('focusSouth');await click('walkSite');await snap('球场步行')
 assert(await p.evaluate(()=>sim.s.walk&&sim.s.z>263))
 await p.keyboard.press('k');await click('focusNorth');await click('replay')
 await p.setViewportSize({width:390,height:844});await click('waterBtn');await snap('手机南区')
 await click('surveyBtn');await snap('手机校准')
 assert.deepEqual(errors,[])
 console.log('offline review passed')
}finally{await b.close()}
