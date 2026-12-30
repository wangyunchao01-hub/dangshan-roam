// npm ci && npm run build && node mobile-test.mjs [path/to/single-file.html]
import {chromium} from 'playwright-core'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

mkdirSync('work',{recursive:true})
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
const url=pathToFileURL(process.argv[2]||'work/play.html')
url.searchParams.set('test','1')
const errors=[]
const portrait={width:390,height:844}, landscape={width:844,height:390}
const meters=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const angle=(a,b)=>Math.abs(Math.atan2(Math.sin(a-b),Math.cos(a-b)))

try {
 const page=await browser.newPage({viewport:portrait,deviceScaleFactor:2,offline:true,isMobile:true,hasTouch:true})
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,240))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
 const cdp=await page.context().newCDPSession(page)
 const wait=(ms=280)=>page.waitForTimeout(ms)
 const shot=label=>page.screenshot({path:'work/mobile-'+label+'.png',scale:'css'})
 const tap=async selector=>{await page.locator(selector).tap({timeout:6500});await wait(420)}
 const state=()=>page.evaluate(()=>{
  const {s,camera}=sim
  return {x:s.x,z:s.z,free:s.free,orbit:s.orbit,pause:s.pause,cruise:!!s.cruise,
    pos:camera.position.toArray(),scale:window.visualViewport.scale,scroll:[scrollX,scrollY]}
 })
 const dispatch=(type,list=[])=>cdp.send('Input.dispatchTouchEvent',{
  type:'touch'+type,
  touchPoints:list.map(([x,y],i)=>({x,y,id:i+1,force:1,radiusX:5,radiusY:5}))
 })
 // All actions go through the emulated Chrome touchscreen. No direct writes to the game state.
 const move=async (from,to,frames=8)=>{
  for(let i=1;i<=frames;i++){
   const p=from.map(([x,y],j)=>[x+(to[j][0]-x)*i/frames,y+(to[j][1]-y)*i/frames])
   await dispatch('Move',p)
   await wait(19)
  }
 }
 const gesture=async (from,to)=>{
  await dispatch('Start',from)
  await move(from,to)
  await dispatch('End')
  await wait()
  return state()
 }
 await page.goto(url.href)
 await page.waitForFunction(()=>document.documentElement.dataset.ready&&window.sim,null,{timeout:45000})
 await wait(550)
 const start=await state()
 const validate=(tag,s)=>{
  assert.equal(s.free,true,tag+' must stay in free mode')
  assert(meters(start,s)<1e-5,tag+' must not move car')
  assert([s.orbit.x,s.orbit.z,s.orbit.yaw,s.orbit.tilt,s.orbit.distance,...s.pos].every(Number.isFinite),tag+' invalid camera')
  assert(s.orbit.distance>0&&s.pos[1]>0,tag+' camera below ground')
  assert(Math.abs(s.scale-1)<.005,tag+' triggered native page zoom')
  assert.deepEqual(s.scroll,[0,0],tag+' scrolled document')
  console.log(tag,...['x','z','yaw','tilt','distance'].map(k=>s.orbit[k].toFixed(3)))
  return s.orbit
 }
 const initial=validate('mobile default',start)
 await shot('portrait')
 let s=await gesture([[222,410]],[[135,453]])
 let panned=validate('single-finger drag',s)
 assert(meters(initial,panned)>1,'drag failed to move camera center')
 assert(Math.hypot(...s.pos.map((v,i)=>v-start.pos[i]))>1,'rendered camera did not follow drag')
 const small=[[150,420],[240,420]],wide=[[88,420],[302,420]]
 const near=validate('spread to zoom in',await gesture(small,wide))
 assert(near.distance<panned.distance*.90,'spread did not zoom in')
 const far=validate('pinch to zoom out',await gesture(wide,small))
 assert(far.distance>near.distance*1.10,'pinch did not zoom out')
 const spun=validate('two-finger rotation',await gesture([[108,420],[282,420]],[[133,359],[257,481]]))
 assert(angle(spun.yaw,far.yaw)>.17,'rotation did not change yaw')
 const tilted=validate('two-finger tilt',await gesture([[123,365],[267,365]],[[123,488],[267,488]]))
 const other=validate('reverse tilt',await gesture([[123,488],[267,488]],[[123,365],[267,365]]))
 assert(Math.max(Math.abs(tilted.tilt-spun.tilt),Math.abs(other.tilt-tilted.tilt))>.06,'parallel swipe did not change tilt')
 assert(angle(tilted.yaw,spun.yaw)<.12,'parallel swipe caused unwanted rotation')
 await shot('rotated')
 // CDP touchEnd ends the listed contacts. Leave the second finger down for a continued pan.
 await dispatch('Start',small)
 await move(small,wide)
 await wait()
 const beforeUp=validate('before lift',await state())
 await dispatch('End',[wide[0]])
 await wait(95)
 const afterUp=validate('lift first finger',await state())
 assert(meters(beforeUp,afterUp)<Math.max(2,beforeUp.distance*.02),'camera jumped on pointerup')
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{id:2,x:245,y:416}]})
 await wait(125)
 await dispatch('End')
 const single=validate('remaining finger',await state())
 assert(meters(afterUp,single)>.3,'remaining finger could not move the map')
 await dispatch('Start',small)
 await move(small,wide)
 await dispatch('Cancel')
 await wait()
 const cancelled=validate('touch cancel',await state())
 const resumed=validate('after touch cancel',await gesture([[182,420]],[[234,416]]))
 assert(meters(cancelled,resumed)>.25,'gesture after touch cancel failed')
 assert(Math.abs(resumed.distance/cancelled.distance-1)<.05,'stale touch caused unintended zoom')
 await page.touchscreen.tap(197,426)
 await wait(80)
 await page.touchscreen.tap(198,426)
 await wait(480)
 const doubled=validate('double tap',await state())
 assert(doubled.distance<resumed.distance*.80,'double tap did not zoom')
 await tap('#mallBtn')
 const wanda=validate('Wanda',await state())
 assert(Math.abs(wanda.x-48)<2&&wanda.distance>76,'mall viewpoint is not framed for portrait')
 await shot('mall')
 await tap('#northBtn')
 await wait(400)
 const north=validate('face north',await state())
 assert(angle(north.yaw,-Math.PI/2)<.05,'north control ineffective')
 await tap('#overviewBtn')
 await wait(550)
 const home=validate('overview',await state())
 assert(home.distance>12000&&Math.hypot(home.x-1460,home.z+544)<30,'overview failed to restore the city')
 await shot('overview')
 await page.setViewportSize(landscape)
 await wait(460)
 const rotated=validate('landscape default',await state())
 const closer=validate('landscape zoom',await gesture([[344,187],[500,187]],[[260,187],[584,187]]))
 assert(closer.distance<rotated.distance*.9,'landscape pinch ineffective')
 await shot('landscape')
 await tap('#miniwrap')
 await tap('#sat')
 await shot('landscape-map')
 await tap('#placesTab')
 await tap('#points button:nth-child(8)')
 await tap('#teleport')
 const target=validate('free-mode teleport',await state())
 assert(meters(target,closer)>25,'teleport did not move observer')
 await tap('#freeBtn')
 const returned=await state()
 assert(!returned.free&&meters(start,returned)<.001,'switching back lost the car')
 await shot('driving')
 await tap('#freeBtn')
 validate('return to free mode',await state())
 await page.setViewportSize(portrait)
 await wait(500)
 await tap('#miniwrap')
 await shot('portrait-map')
 await tap('#placesTab')
 await tap('#tour')
 const cruise=await state()
 assert(!cruise.free&&cruise.cruise,'cruise did not resume driving')
 await wait(950)
 assert(meters(cruise,await state())>.5,'cruise did not move the car')
 await tap('#trip')
 const keys=await page.locator('#pad button').evaluateAll(all=>Object.fromEntries(all.map(b=>{
  const r=b.getBoundingClientRect()
  return [b.dataset.key,[r.x+r.width/2,r.y+r.height/2]]
 })))
 const beforeDrive=await state()
 await dispatch('Start',[keys.KeyW,keys.KeyD])
 await wait(700)
 const turning=await page.evaluate(()=>({v:sim.s.speed,s:sim.s.steer,pressed:[...sim.s.pressed]}))
 await dispatch('End')
 await wait(220)
 assert(turning.v>0&&Math.abs(turning.s)>.1&&turning.pressed.length===2,'simultaneous touch steering and throttle failed')
 assert(meters(beforeDrive,await state())>.25,'touch buttons did not move vehicle')
 assert(await page.evaluate(()=>!sim.s.pressed.size),'touch controls not released')
 console.log('touch driving',turning)
 assert.deepEqual(errors,[],'unexpected JS errors or network requests')
 console.log('Offline mobile regression passed')
} catch(e) {
 if(errors.length)console.error(errors)
 throw e
} finally {await browser.close()}
