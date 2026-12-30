// Run against an offline build, e.g. node test-camera.mjs work/play.html
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {thirdPerson} from './src/chase.js'
import {inside} from './src/region.js'
import {cast} from './src/physics.js'
import city from './src/data.json' with {type:'json'}
import outer from './src/district.json' with {type:'json'}
import {Vector3} from 'three'

// Sweep a camera through 360° on each side of buildings, including a
// constrained parking spot at the foot of a wall. Validate the actual boom.
const walls=[...city.bld.map(b=>b[1]),city.mall,...outer.bld.map(b=>b[0])]
let tested=0,lifted=0
for(const [x,z] of [[-29,-9],[25,15],[-130,-616],[-90,-623],[16,-24],[60,13]]){
 assert(!walls.some(p=>inside(x,z,p)),'invalid camera test centre')
 const s={x,z,cam:0,a:0,pressed:new Set(),speed:0},camera={position:new Vector3(),aspect:1.6,fov:56},look=new Vector3()
 const c=thirdPerson(s,camera)
 c.reset()
 for(let i=0;i<240;i++){
  s.view=i*Math.PI/120;s.pitch=-.17;s.zoom=3
  c.tick(look,1/40,.013,0)
  const eye=camera.position
  assert(eye.y>.45&&eye.distanceTo(new Vector3(x,1.173,z))>4.8)
  assert(!cast(x,z,1.173,eye.clone()),'camera crossed a wall')
  if(eye.y>5)lifted++
  tested++
 }
}
assert(lifted>0)
console.log('车周镜头',tested,'帧，狭窄处自动升高',lifted,'帧')
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const url=pathToFileURL(process.argv[2]||'work/play.html').href+'?test'
const errors=[]
mkdirSync('work/camera',{recursive:true})
try {
 for(const mobile of [false,true]){
  const p=await browser.newPage({isMobile:mobile,hasTouch:mobile,offline:true,deviceScaleFactor:mobile?2:1,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  p.setDefaultTimeout(16000)
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,900))})
  p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await p.goto(url)
  await p.waitForFunction(()=>!!window.sim&&document.documentElement.dataset.ready)
  const tap=id=>p.locator(id)[mobile?'tap':'click']()
  const shot=async n=>{await p.waitForTimeout(410);await p.screenshot({path:'work/camera/'+n+'.jpg',quality:94})}
  const state=()=>p.evaluate(()=>{
   const {s,camera,car}=sim
   const eye=camera.position,dx=s.x-eye.x,dz=s.z-eye.z
   const ndc=car.group.position.clone().project(camera)
   return {view:s.view,zoom:s.zoom,pitch:s.pitch,mode:s.mode,cruise:!!s.cruise,walk:s.walk,free:s.free,speed:s.speed,
    range:Math.hypot(dx,dz,eye.y-1.17),bearing:Math.atan2(dz,dx)-s.a,center:[ndc.x,ndc.y],height:eye.y,visible:car.group.visible}
  })
  const centered=async()=>{
   await p.waitForTimeout(460)
   const s=await state()
   assert.equal(s.mode,4)
   assert(s.visible&&s.center.every(v=>Math.abs(v)<.89))
   assert(Math.abs(s.bearing)<.07&&s.view===0&&s.pitch===0&&s.zoom===1)
  }
  if(!mobile){
   await centered();await shot('rear')
   await p.mouse.move(890,352);await p.mouse.down()
   await p.mouse.move(708,400,{steps:7});await p.mouse.up()
   await p.mouse.wheel(0,208)
   await shot('side')
   const side=await state()
   assert(Math.abs(side.view-.0058*(890-708))<.01&&side.zoom>1.2&&side.pitch>.13&&side.height>4)
   await p.keyboard.down('w')
   await p.waitForTimeout(2400)
   const moved=await state()
   await p.keyboard.up('w')
   assert(moved.speed>2&&Math.abs(side.view-moved.view)<.001)
   await p.keyboard.press('z');await centered()
   for(let i=0;i<5;i++){await p.keyboard.press('c');assert.equal((await state()).mode,i)}
   await p.keyboard.press('t')
   await p.keyboard.press('l')
   await p.waitForTimeout(1800)
   await p.keyboard.down('q');await p.waitForTimeout(380);await p.keyboard.up('q')
   await shot('tour')
   const cruise=await state()
   assert(cruise.cruise&&cruise.view<-.15)
   await p.keyboard.press('l')
   await p.keyboard.press('f');assert((await state()).walk)
   await p.keyboard.press('f');await centered()
   await p.keyboard.press('x');assert((await state()).free)
   await p.keyboard.press('x');await centered()
  }else{
   assert((await state()).free)
   await tap('#freeBtn');await centered()
   await shot('phone-rear')
   const cdp=await p.context().newCDPSession(p)
   const send=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type:'touch'+type,touchPoints:pts.map(([x,y],j)=>({x,y,id:j+1,radiusX:5,radiusY:5,force:1}))})
   await send('Start',[[244,360]])
   await send('Move',[[120,406]])
   await send('End',[])
   await shot('phone-side')
   const side=await state()
   assert(side.view>1&&side.pitch>.2)
   await send('Start',[[124,334],[264,334]])
   await send('Move',[[153,334],[235,334]])
   await send('End',[])
   await p.waitForTimeout(420)
   const far=await state()
   assert(far.zoom>1.59&&far.range>side.range*1.13&&Math.abs(far.view-side.view)<.001)
   await send('Start',[[153,334],[235,334]])
   await send('Move',[[124,334],[264,334]])
   await send('End',[])
   assert(Math.abs((await state()).zoom-1)<.01)
   await tap('#camHome');await centered()
   await p.setViewportSize({width:844,height:390});await p.waitForTimeout(450)
   const box=await p.locator('[data-key=KeyW]').boundingBox(),throttle=[Math.round(box.x+box.width/2),Math.round(box.y+box.height/2)]
   await send('Start',[throttle,[520,158]])
   await send('Move',[throttle,[423,200]])
   await p.waitForTimeout(480)
   const drive=await state()
   assert(drive.speed>.5&&drive.view>.7&&drive.pitch>.16)
   await send('End',[])
   await shot('phone-drive')
   await tap('#camera')
   assert.equal((await state()).mode,0)
   await tap('#camHome')
   await centered()
  }
  console.log(mobile?'手机横竖屏触摸':'桌面键鼠','第三人称驾驶测试通过')
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
