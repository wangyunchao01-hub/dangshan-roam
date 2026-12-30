import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:1600,height:960},offline:true})
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
 const shot=async(name,ms=580)=>{await p.waitForTimeout(ms);await p.screenshot({path:'work/'+name+'.jpg',quality:95})}
 await p.evaluate(()=>{document.getElementById('toast').style.display='none';document.getElementById('hints').style.display='none'})
 await p.locator('#miniwrap').click();await p.locator('#placesTab').click();await p.locator('#points button').nth(6).click();await p.locator('#teleport').click()
 await shot('north-road',920)
 await p.locator('#freeBtn').click()
 await p.evaluate(()=>{document.getElementById('freeTip')?.classList.add('gone')})
 for (let [name,x,z,yaw,tilt,distance,height=0] of [
  ['north',-24,-307,-1.69,.57,100],['north-in',-24,-297,1.49,.46,103],
  ['campus',-354,-253,-Math.PI/2,1.2,109],['near-school',-354,-263,1.47,.47,99],
  ['east',298,141,-1.85,.85,387],['west',-292,1,-1.5,1.07,419],['town',0,2,-Math.PI/2,1.53,893],
  ['south',96,184,-.95,.53,264],['aerial-match',75,240,-.81,.29,161,9],['riverfront',98,272,-1,.4,150,7],['plaza',36,0,0,.54,161,2],
  ['plaza2',43,9,-.24,.47,148,3],['plaza3',30,7,.16,.42,135,3],
  ['plaza4',62,6,-.035,.62,215,1],['hall',36,301,-.87,.137,39,6],['sunset',74,230,-.82,.254,163,12]]){
  await p.evaluate(o=>Object.assign(sim.s.orbit,{...o,hx:o.x,hz:o.z,span:o.distance}),{x,z,yaw,tilt,distance,height})
  if(name==='sunset'){await p.evaluate(()=>sim.s.sunset=true);await p.waitForTimeout(1950)}
  await shot(name,330)
 }
 await p.locator('#miniwrap').click();await p.locator('#storeTab').click()
 await shot('town-stores')
 await p.locator('#sat').click();await shot('town-sat')
 assert.deepEqual(errors,[])
}finally{await b.close()}
