import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
try{
for(let mobile of [false,true]){
 let p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1360,height:820},deviceScaleFactor:mobile?2:1,isMobile:mobile,hasTouch:mobile,offline:true})
 p.on('pageerror',err=>console.error(err.message));p.on('console',m=>{if(m.type()==='error')console.error(m.text())})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?free=1&test')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:18000})
 const shot=async(name,ms=460)=>{await p.waitForTimeout(ms);await p.screenshot({path:'work/'+(mobile?'ph-':'pc-')+name+'.jpg',quality:94,scale:'device'})}
 await shot('start')
 await p.locator('#miniwrap').click();await p.locator('#placesTab').click();await p.locator('#points button').nth(1).click();await p.locator('#teleport').click()
 await shot('pair',1700)
 await p.locator('#mallBtn').click()
 await shot('mall')
 if(!mobile){
  await p.evaluate(()=>Object.assign(sim.s.orbit,{x:43,z:42,distance:72,yaw:.832,tilt:.397}))
  await shot('aerial')
  await p.evaluate(()=>Object.assign(sim.s.orbit,{x:32,z:109,distance:40,yaw:0,tilt:.47}))
  await shot('west')
 }
 if(await p.locator('#venues').count()){
  for(let i=0;i<10;i++){
   await p.locator('#miniwrap').click()
   await p.locator('#storeTab').click()
   await p.locator('#venues button').nth(i).click()
   await p.locator('#teleport').click()
   await shot('shop'+i,650)
  }
 }
 await p.close()
}
}finally{await b.close()}
