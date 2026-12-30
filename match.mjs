import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const p=await b.newPage({viewport:{width:1800,height:962},offline:true})
 p.on('pageerror',e=>console.log(e.message))
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test&free=1')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
 await p.evaluate(()=>{let {s,camera}=window.sim;document.querySelector('#hud').style.display='none';const yaw=.00829806,tilt=.778684,distance=(131.3041-.9)/Math.sin(tilt); const x=613.44+distance*Math.cos(tilt)*Math.cos(yaw),z=-800.769+distance*Math.cos(tilt)*Math.sin(yaw);Object.assign(s.orbit,{x,z,hx:x,hz:z,height:0,yaw,tilt,distance,span:distance}); camera.fov=Math.atan(733/1958.96)*360/Math.PI;camera.setViewOffset(2744,1466,40.4,7.65,2744,1466);camera.updateProjectionMatrix()})
 await p.waitForTimeout(1100);await p.screenshot({path:'work/修复后.jpg',quality:95})
}finally{await b.close()}
