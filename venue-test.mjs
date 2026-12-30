// node venue-test.mjs [path/to/standalone.html] — use the bundled Chrome test entry.
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const url=pathToFileURL(process.argv[2]||'work/play.html')
url.searchParams.set('test','1')
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,offline:true,isMobile:true,hasTouch:true})
 page.setDefaultTimeout(6500)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const el=s=>page.locator(s)
 const wait=(ms=180)=>page.waitForTimeout(ms)
 const tap=async target=>{await (typeof target==='string'?el(target):target).tap();await wait()}
 const shot=label=>page.screenshot({path:'work/mobile-venue-'+label+'.png',scale:'css'})
 const state=()=>page.evaluate(()=>{
  const {s,camera}=sim,car=s.walk&&s.park?s.park:s
  return {car:[car.x,car.z],walk:!!s.walk,free:s.free,pause:s.pause,cruise:!!s.cruise,orbit:s.orbit,eye:camera.position.toArray()}
 })
 const changed=(a,b)=>Math.hypot(...a.map((n,i)=>n-b[i]))
 const places=async()=>{
  assert(await el('#points button').first().isVisible(),'regular places must appear first')
  assert(!await el('#venues button').first().isVisible(),'store list wrongly shown in places tab')
 }
 const stores=async()=>{
  await tap('#storeTab')
  assert(!await el('#points button').first().isVisible(),'places still on screen after switching tabs')
  const buttons=el('#venues button')
  assert.equal(await buttons.count(),11,'expected eleven storefronts')
  for(let i=0;i<11;i++)assert(await buttons.nth(i).isVisible(),'hidden storefront '+(i+1))
  const names=(await buttons.allTextContents()).map(s=>s.replace(/\s+/g,''))
  assert.equal(new Set(names).size,11,'duplicate store names')
  assert.match(names[0],/麦当劳/)
  assert.match(names[6],/汉庭酒店/)
  return names
 }
 async function openStores(){
  await tap('#miniwrap')
  assert((await state()).pause,'map did not pause the scene')
  await tap('#placesTab')
  await places()
  return stores()
 }
 const select=async i=>{
  await tap(el('#venues button').nth(i))
  const selected=(await el('#selected').textContent()).replace(/\s+/g,'')
  assert(selected.length,'empty venue selection')
  if(i===0)assert.match(selected,/麦当劳/)
  if(i===6)assert.match(selected,/汉庭酒店/)
  return selected
 }
 async function inspectStore(i,tag){
  const before=await state()
  await openStores()
  const name=await select(i)
  await tap('#teleport')
  await wait(450)
  const after=await state(),o=after.orbit
  assert(after.free&&!after.pause&&!after.cruise,tag+' did not enter free mode')
  assert(!await el('#mapPanel').isVisible(),'map still open after selecting storefront')
  assert(changed(after.car,before.car)<.01,'viewing '+name+' moved the parked car')
  assert([o.x,o.z,o.yaw,o.tilt,o.distance,...after.eye].every(Number.isFinite),tag+' invalid scene coordinates')
  assert(o.distance>0&&o.distance<145&&after.eye[1]>0,tag+' did not get a close view of '+name)
  await shot(tag)
  console.log(tag,name,'focus',o.x,o.z,'distance',o.distance,'height',after.eye[1].toFixed(2))
  return after
 }
 async function navigate(i){
  const before=await state()
  await openStores()
  const name=await select(i)
  await tap('#go')
  await el('#nav').waitFor({state:'visible'})
  const after=await state()
  assert(!after.free&&!after.pause&&!after.walk&&!after.cruise,'navigation must return to driving')
  assert(changed(after.car,before.car)<.01,'navigation unexpectedly teleported the car')
  assert.equal((await el('#dest').innerText()).replace(/\s+/g,''),name)
  assert.match(await el('#remain').innerText(),/[1-9]/,'no route distance shown for '+name)
  await shot('navigation-'+(i+1))
  await tap('#cancel')
  assert(!await el('#nav').isVisible(),'route cancellation failed')
 }

 await page.goto(url.href)
 await page.waitForFunction(()=>document.documentElement.dataset.ready&&window.sim,null,{timeout:45000})
 await wait(480)
 assert((await state()).free,'phone should open in free mode')
 console.log('venue order',await openStores())
 await shot('portrait-list')
 const seen=new Set()
 for(let i=0;i<11;i++)seen.add(await select(i))
 assert.equal(seen.size,11,'some store buttons did not change the selected venue')
 await tap('#placesTab')
 await places()
 await tap('#mapPanel .x')
 const juran=await inspectStore(7,'juran')
 assert(juran.orbit.z<0&&juran.orbit.x>0,'Juran must be north of Wanda')
 const pizza=await inspectStore(8,'pizza')
 assert(pizza.orbit.x>0&&pizza.orbit.z>0,'Pizza Hut should be on the mall frontage')
 await inspectStore(10,'gold')
 const tree=await inspectStore(9,'greentree')
 assert(tree.orbit.x<0&&tree.orbit.z>0,'Hotel should be in southwest block')
 const mc=await inspectStore(0,'mcdonalds')
 for(let i=1;i<11;i++)await navigate(i)
 // Open directly from driving, then switch to walking via the normal F binding.
 const hotel=await inspectStore(6,'hotel')
 assert(changed(mc.eye,hotel.eye)>1,'both storefronts resolved to the same view')
 await tap('#freeBtn')
 assert(!(await state()).free,'return from hotel view failed')
 await page.keyboard.press('f')
 await wait(250)
 assert((await state()).walk,'the walk shortcut did not leave the car')
 await inspectStore(0,'from-walk')
 await page.setViewportSize({width:844,height:390})
 await wait(420)
 await openStores()
 await shot('landscape-list')
 await tap('#placesTab')
 await places()
 await tap('#mapPanel .x')
 await navigate(0)
 assert.deepEqual(errors,[],'unexpected JS errors or external requests')
 console.log('Offline storefront regression passed')
}catch(e){
 if(errors.length)console.error(errors)
 throw e
}finally{await browser.close()}
