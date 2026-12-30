import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const f=spawn('ffmpeg',['-nostdin','-y','-loglevel','error','-f','image2pipe','-vcodec','mjpeg','-framerate','24','-i','-','-f','lavfi','-i','anoisesrc=color=pink:amplitude=0.10:sample_rate=48000:duration=24','-f','lavfi','-i','sine=frequency=81:duration=24:sample_rate=48000','-filter_complex',"[1:a]highpass=f=70,lowpass=f=1200[a];[2:a]volume='if(between(t,4,19.3),0.025,0.16)':eval=frame,tremolo=f=3.9:d=0.18[b];[a][b]amix=inputs=2,afade=t=in:d=0.45,afade=t=out:st=23.4:d=0.6,volume=1.3[out]",'-map','0:v','-map','[out]','-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','112k','-movflags','+faststart','work/preview.mp4'],{stdio:['pipe','inherit','inherit']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 page.on('pageerror',e=>console.log('error',String(e)))
 await page.addInitScript(()=>{
  let jobs=new Map(),num=0,t
  window.requestAnimationFrame=cb=>{jobs.set(++num,cb);return num}
  window.cancelAnimationFrame=i=>jobs.delete(i)
  window.nextFrame=()=>{
   if(!t)t=performance.now()
   t+=1000/24
   const current=[...jobs.values()];jobs.clear();current.forEach(cb=>cb(t))
  }
 })
 await page.goto(pathToFileURL('work/play.html').href+'?test')
 await page.evaluate(()=>{window.nextFrame()})
 await page.waitForTimeout(450)
 for(let i=0;i<576;i++){
  if(i===0)await page.keyboard.press('p')
  let report=await page.evaluate(i=>{
   let {s,jump}=sim
   if(i===0){s.speed=10;document.getElementById('toast').style.display='none'}
   let el=id=>document.getElementById(id)
   const ease=t=>t*t*(3-2*t)
   const store=k=>{
    el('miniwrap').click();el('storeTab').click();el('venues').children[k].click();el('teleport').click()
   }
   if(i===96){
    el('freeBtn').click();el('mallBtn').click()
   }
   if(i>=96&&i<240){
    let t=ease((i-96)/144)
    Object.assign(s.orbit,{x:47.6,z:45.45,distance:162-112*t,tilt:.63-.51*t,yaw:1.27-.44*t})
   }
   if(i===240)store(7)
   if(i>=240&&i<300){let t=ease((i-240)/60);s.orbit.yaw=-.71+.20*t;s.orbit.distance=79-8*t}
   if(i===300)store(8)
   if(i>=300&&i<348){let t=ease((i-300)/48);s.orbit.yaw=1.457+.20*t;s.orbit.distance=16-4*t}
   if(i===348)store(9)
   if(i>=348&&i<396){let t=ease((i-348)/48);s.orbit.yaw=3.18-.12*t;s.orbit.distance=16.5-2.7*t}
   if(i===396)store(6)
   if(i>=396&&i<464){let t=ease((i-396)/68);s.orbit.yaw=-1.03-.29*t;s.orbit.distance=139-17*t}
   if(i===464){el('freeBtn').click();jump(-18,-272,-1.71);s.sunset=true;s.view=0;
      for(let j=0;j<33;j++){s.speed=0;nextFrame()}}
   if(i>=464){s.a=-1.736+.113*ease(Math.max(0,Math.min(1,(i-503)/33)));s.view=0;s.speed=11.5}
   if(i>95)el('hints').style.display='none'
   el('toast').hidden=true
   nextFrame()
   return [s.x,s.z,s.speed]
  },i)
  const bytes=await page.screenshot({type:'jpeg',quality:91,timeout:30000})
  if(!f.stdin.write(bytes))await once(f.stdin,'drain')
  if(i%60===0)console.log(i,report)
 }
 f.stdin.end()
 console.log('ffmpeg',await once(f,'close'))
}finally{
 if(!f.stdin.writableEnded)f.stdin.end()
 await browser.close()
}
