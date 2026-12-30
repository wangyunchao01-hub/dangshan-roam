import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const errors=[]
fs.mkdirSync('work/shots',{recursive:true})
try{
 const p=await b.newPage({viewport:{width:1600,height:960},offline:true})
 p.on('pageerror',e=>errors.push(e.message))
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test&free=1')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
 const shot=async(name,ms=250)=>{await p.waitForTimeout(ms);await p.screenshot({path:'work/shots/'+name+'.jpg',quality:95})}
 await p.evaluate(()=>{for(const id of ['toast','hints','freeTip']) {let e=document.getElementById(id);if(e)e.style.display='none'}})
 await p.evaluate(()=>{document.getElementById('hud').style.display='none'})
 for (let [name,x,z,yaw,tilt,distance,height=0] of [
  ['town',-140,-109,-1.57,1.56,2140],
  ['spring',-1015,-810,-1.26,.74,286,11],['upper',-295,-854,1.23,.48,505,12],
  ['north',218,-810,-1.46,.76,349,9],['corner',407,493,-1.1,.65,306,3],
  ['ring',-27,-280,-1.42,.74,985,9],['pitch',202,-591,-.84,.48,104,2],
  ['gate',-183,-558,-1.3,.33,158,4],['waterside',-255,-523,-.51,.18,62,2],
  ['east',578,-252,-1.98,.425,131,4],['lake',658,221,2.54,.29,110,4],
  ['walk',188,334,-.4,.28,102,3],['green',-696,-207,-1.24,.31,105,2],
  ['park',266,-541,-1.76,.31,184,4],
  ['sunset',-147,-519,-1.27,.24,166,5],['night',-78,-556.7,-1.98,.17,55,11],
  ['evening',-225,-500,-1.42,.25,175,4],['eve',648,260,2.65,.18,119,5]
 ]){
  await p.evaluate(o=>Object.assign(sim.s.orbit,{...o,hx:o.x,hz:o.z,span:o.distance}),{x,z,yaw,tilt,distance,height})
  if(name==='sunset'){await p.evaluate(()=>sim.s.sunset=true);await p.waitForTimeout(2050)}
  await shot(name,230)
 }
 assert.deepEqual(errors,[])
 console.log('park shots done')
}finally{await b.close()}
