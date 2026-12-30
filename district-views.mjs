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
 const map=async()=>{await p.locator('#miniwrap').click()}
 await map();await p.locator('#districtTab').click()
 await shot('map')
 await p.locator('#sat').click();await shot('sat')
 await p.locator('#basic').click()
 const open=async(...args)=>{for(const [tab,list,i,n]of args){if(n!=='old')await map()
  await p.locator('#'+tab).click();await p.locator('#'+list+' button').nth(i).click()
  await p.locator('#teleport').click()
  await shot(n,445)
 }}
 await open(['districtTab','districtPoints',0,'old'],['districtTab','districtPoints',1,'tower'],['placesTab','points',10,'campus'],['placesTab','points',11,'market'],['placesTab','points',12,'hao'])
 await p.evaluate(()=>{document.getElementById('hud').style.display='none'})
 for (let [name,x,z,yaw,tilt,distance,height=0] of [
  ['town',-151,-121,-1.57,1.56,2140],['walled',-90,-595,-1.99,.58,310,6],
  ['south',278,605,-1.48,.69,622,5],['west',-1000,387,-1.27,.53,533,11],
  ['east',842,-331,1.92,.45,602,7],['north',52,-940,2,.58,655,8],
  ['mall',-25,-17,-2.2,.186,61,11],['bridge',-25,-392,-1.57,.157,62,6],['river',-78,-556.7,-2.18,.18,68,10],['street',-139,-612,2.92,.12,31,2.6],['lane',-244,-581,2.88,.13,29,1.9],
  ['lidu',68,-1087,.2,.12,58,3.2],['top',0,0,-1.7,1.14,1266],['sunset',-135,-556,-1.82,.176,159,8],['night',-78,-556.7,-1.98,.17,55,11],['lantern',-256,-579,2.82,.125,32,2.4],['evening',-123,-600,3.02,.125,55,4]
 ]){
  await p.evaluate(o=>Object.assign(sim.s.orbit,{...o,hx:o.x,hz:o.z,span:o.distance}),{x,z,yaw,tilt,distance,height})
  if(name==='sunset'){await p.evaluate(()=>sim.s.sunset=true);await p.waitForTimeout(2050)}
  await shot(name,230)
 }
 assert.deepEqual(errors,[])
 console.log('district shots done')
}finally{await b.close()}
