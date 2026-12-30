// Fixed time steps for a silent in-engine walkthrough. Each frame comes directly
// from the WebGL canvas of the built local page, with no additional lighting.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [file='work/jt-preview.html',dir='work/jt-frames',only]=process.argv.slice(2)
const url=pathToFileURL(file).href
fs.mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 const page=await b.newPage({offline:true,viewport:{width:1280,height:720}})
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,300))})
 page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
 page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|行人模型未载入/.test(m.text()))errors.push(m.text().slice(0,300))})
 await page.addInitScript(()=>{
   let next=[],t
   window.requestAnimationFrame=cb=>next.push(cb)
   window.frame=(k=-1,n=0,spot=0)=>{
     t=(t||performance.now())+1000/30
     let s=sim.s
     if(k>=0){
       const p=k/(n-1),curve=p*p*(3-2*p)
       if((spot===1&&!s.night)||spot===5)s.pressed.add('KeyW')
       if(spot===6){
         if(k<53)s.pressed.add('KeyW')
         else s.pressed.delete('KeyW')
       }
       if(spot===3){s.a=2.09+.5*curve;s.pitch=-.115+.078*curve}
       if(spot===1&&s.night){s.a=.56-.54*curve;s.pitch=-.08+.04*curve}
     }
     let jobs=next;next=[]
     for(const f of jobs)f(t)
     if(k>=0)return document.getElementById('world').toDataURL('image/jpeg',.95).split(',')[1]
   }
 })
 let idx=0
 for(const [spot,slot,n] of [[1,0,105],[5,0,90],[6,0,120],[3,1,120],[1,2,105]]){
   if(only&&only!==String(spot)){idx+=n;continue}
   await page.goto(url+'?test&spot='+spot+'&time='+slot)
   // Start the running track shot just before the straight, at the
   // right edge of the path. Leave room for oncoming pedestrians.
   if(spot===5)await page.evaluate(()=>Object.assign(sim.s,{x:222.6,z:-536.65,a:.064,cam:.064}))
   await page.evaluate(()=>frame())
   await page.waitForTimeout(350)
   for(let i=0;i<14;i++)await page.evaluate(()=>frame())
   for(let i=0;i<n;i++){
     const jpeg=await page.evaluate(args=>frame(...args),[i,n,spot])
     const data=Buffer.from(jpeg,'base64')
     assert.ok(data.length>20000)
     fs.writeFileSync(dir+'/'+String(idx++).padStart(4,'0')+'.jpg',data)
     if(i%32===0)console.log('Frame',idx,spot,Math.round(data.length/1000)+'kB')
   }
   console.log(spot,await page.evaluate(()=>[sim.s.x,sim.s.z,sim.s.speed]))
   assert.deepEqual(errors,[])
 }
}finally{await b.close()}
