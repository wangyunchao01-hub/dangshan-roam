import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const [source='work/jt-preview.html',folder='work/jt-views',set='1,2,3,4,5,6,31,32',mode='normal']=process.argv.slice(2)
const mobile=mode==='mobile', size=mode==='large'?[1728,972]:mobile?[390,844]:[1152,648]
fs.mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:size[0],height:size[1]},offline:true,hasTouch:mobile})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,250))})
 p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error'||m.text().includes('GL_INVALID')){errors.push(m.text().slice(0,1300));if(errors.length<5)console.error(errors.at(-1))}})
 await p.goto(pathToFileURL(source).href+'?test')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:30000})
 const shot=async(suffix,wait=360)=>{
  await p.waitForTimeout(wait)
  await p.screenshot({path:folder+'/'+suffix+'.jpg',quality:96})
  console.log(suffix,await p.evaluate(()=>[sim.s.x,sim.s.z,sim.s.a,sim.s.sunset,sim.s.night,sim.renderer.info.render.calls,sim.renderer.info.render.triangles,sim.renderer.getPixelRatio()]))
 }
 await shot('entry',950)
 if(mode!=='original'){
  await p.click('#jt-open');await shot('menu',200);await p.click('#jt-open')
  await p.keyboard.press('v')
  for(const i of set.split(',')){
   let night=+i[1]||0
   await p.keyboard.press(i[0])
   await p.evaluate(n=>{sim.s.sunset=!!n;sim.s.night=n===2},night)
   await shot('view'+i,i.length>1?2600:400)
  }
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
