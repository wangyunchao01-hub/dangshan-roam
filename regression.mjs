import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const data=JSON.parse(readFileSync('src/data.json'))
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:880}})
 const errors=[],external=[]
 page.on('pageerror',e=>errors.push(String(e)))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text());if(m.type()==='log')console.log(m.text())})
 page.on('request',r=>{if(r.url().startsWith('http'))external.push(r.url())})
 await page.goto(pathToFileURL(process.env.HTML||'work/play.html').href+'?test')
 await page.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:45000})
 let key=k=>page.keyboard.press(k), click=k=>page.locator(k).click()
 const state=()=>page.evaluate(()=>{let {x,z,a,mode,speed,walk,pause,dist}=sim.s;return {x,z,a,mode,speed,walk,pause,dist}})
 const wait=ms=>page.waitForTimeout(ms)
 const shot=f=>page.screenshot({path:'work/'+f+'.png'})
 await wait(650)
 let start=await state()
 console.log('start',start)
 await page.keyboard.down('w');await wait(1500);await page.keyboard.up('w')
 let moving=await state();console.log('moving',moving);assert(moving.x>start.x+1&&moving.speed>1)
 await page.keyboard.down('d');await wait(270);await page.keyboard.up('d');assert((await state()).a>moving.a)
 await page.keyboard.down('Space');await wait(800);await page.keyboard.up('Space')
 assert((await state()).speed===0)
 await page.keyboard.down('s');await wait(730);await page.keyboard.up('s');assert((await state()).speed<-.2)
 await key('r');await key('f');let out=await state();assert(out.walk)
 await page.keyboard.down('w');await wait(700);await page.keyboard.up('w')
 let walked=await state();console.log('walking',walked);assert(Math.hypot(walked.x-out.x,walked.z-out.z)>.35)
 await key('f');assert(!(await state()).walk)
 assert.equal((await state()).mode,4);for(let i=0;i<5;i++){await key('c');assert((await state()).mode===i)}
 await key('m');assert((await state()).pause)
 await click('#sat');await wait(300);await shot('satellite')
 await click('#placesTab');await click('#points button:nth-child(8)');await click('#go')
 await wait(300);assert(await page.locator('#nav').isVisible())
 await shot('nav');await click('#cancel')
 for(let i=1;i<=10;i++){
  await key('m');await click('#placesTab');await click('#points button:nth-child('+i+')');await click('#teleport');await wait(90)
  let p=await state();console.log('jump',i,p.x.toFixed(2),p.z.toFixed(2),p.a.toFixed(2))
  assert(Number.isFinite(p.x+p.z+p.a)&&!p.pause)
 }
 await key('m');await click('#basic')
 await page.locator('#bigmap').click({position:{x:366,y:392}});await click('#teleport');await wait(140)
 await key('t');await key('b');await wait(450);await key('b');await key('h');await shot('instructions');await key('Escape')
 await key('v');assert(!await page.locator('#hud').isVisible());await key('v')
 const report=await page.evaluate(data=>{
  let {step,jump,s}=sim
  const report=[]
  for(let [x,z,a] of [[-24,-318,-1.625],[492,9,.028],[14,331,1.559],[-528,0,Math.PI]]){
   jump(x,z,a)
   for(let i=0;i<960;i++)step(s,new Set(['KeyW']),1/120)
   report.push({x:s.x,z:s.z,stop:s.impact})
  }
  // Drive an entire river circuit at a moderate speed with the same binary controls as the keyboard.
  let path=[]
  for(let i of [11,10,9,8,7,6,5,4]){
   let p=data.roads[i].p.slice();if(![4].includes(i))p.reverse()
   for(let j=1;j<p.length;j++){
    let [x,z]=p[j-1],[u,v]=p[j],l=Math.hypot(u-x,v-z),n=Math.ceil(l)
    for(let t=0;t<n;t++)path.push([x+(u-x)*t/n,z+(v-z)*t/n])
   }
  }
  let k0=175;path=path.slice(k0).concat(path.slice(0,k0));let N=path.length;path=path.concat(path.slice(0,150))
  jump(...path[0],.018)
  let k=0,stuck=0,hits={},maxOff=0
  for(let i=0;i<120*640&&k<N;i++){
   const diff=([x,z])=>Math.hypot(x-s.x,z-s.z)
   while(k+1<path.length&&diff(path[k+1])<diff(path[k]))k++
   maxOff=Math.max(maxOff,diff(path[k]))
   const [tx,tz]=path[k+10],target=Math.atan2(tz-s.z,tx-s.x)
   const err=Math.atan2(Math.sin(target-s.a),Math.cos(target-s.a))
   const keys=new Set()
   if(s.speed<7.7)keys.add('KeyW')
   if(Math.abs(err)>.012)keys.add(err>0?'KeyD':'KeyA')
   step(s,keys,1/120)
   if(s.impact){hits[s.impact]=(hits[s.impact]||0)+1;s.impact=null;stuck++}
   if(stuck>50)break
  }
  return {bounds:report,loop:{N,k,dist:s.dist,maxOff,hits,x:s.x,z:s.z}}
 },data)
 console.log('report',JSON.stringify(report),'errors',errors,'external',external)
 // The four bridges now continue to outlying roads. The eastern road bends after x=562.
 assert(report.bounds[0].z< -420&&report.bounds[1].x>568&&report.bounds[2].z>429&&report.bounds[3].x< -621)
 assert(report.bounds.every(b=>b.stop!=='bank'&&b.stop!=='limit'))
 assert(report.loop.k>=report.loop.N)
 assert(!errors.length&&!external.length)
}finally{await browser.close()}
