// Pass the phase II standalone HTML and the current file, in that order.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const p=await b.newPage({viewport:{width:1200,height:900},offline:true})
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 const shots=[['北区',245,-52,-1.37,167,1.1,5],['南区',404,179,-1.38,370,1.16,8]]
 for(const [i,file] of [process.argv[2],process.argv[3]||'work/play.html'].entries()){
  await p.goto(pathToFileURL(file).href+'?test&free=1')
  await p.waitForFunction(()=>document.documentElement.dataset.ready)
  for(const [name,x,z,yaw,distance,tilt,height] of shots){
   await p.evaluate(cam=>{document.getElementById('hud').hidden=true;Object.assign(sim.s.orbit,cam)}, {x,z,hx:x,hz:z,yaw,distance,tilt,height,span:distance})
   await p.waitForTimeout(800)
   const eye=await p.evaluate(()=>sim.camera.position.toArray())
   console.log(name,i,eye)
   assert(Math.abs(eye[1]-distance*Math.sin(tilt)-height)<.1)
   await p.screenshot({path:'work/'+name+(i?'三期':'二期')+'.jpg',quality:95})
  }
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
