import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const folder='work/parkmap'
mkdirSync(folder,{recursive:true})
const url=pathToFileURL(process.argv[2]||'work/play.html').href+'?test&free=1'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 for(const touch of [true,false]){
  const page=await browser.newPage({viewport:touch?{width:390,height:844}:{width:1440,height:900},isMobile:touch,hasTouch:touch,offline:true,deviceScaleFactor:touch?1.5:1})
  page.setDefaultTimeout(14000)
  page.on('pageerror',e=>errors.push(e.message))
  page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
  await page.goto(url)
  await page.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready)
  const save=async(name,ms=150)=>{await page.waitForTimeout(ms);await page.screenshot({path:folder+'/'+name+'.jpg',quality:92})}
  const hit=async id=>{await page.locator(id)[touch?'tap':'click']()}
  const open=async()=>{await hit('#miniwrap');await hit('#parkTab')}
  const point=i=>'#parkPoints button:nth-child('+i+')'
  const check=async()=>{
   assert.equal(await page.locator('#parkPoints button').count(),10)
   assert.equal(await page.locator('#categories button').count(),6)
   assert.equal(await page.locator('#atlasName').textContent(),'环城公园')
   const overflow=await page.evaluate(()=>Array.from(document.querySelectorAll('#categories button,#parkPoints button,#parkKey')).filter(b=>b.scrollWidth>b.clientWidth+1).map(b=>b.innerText))
   assert.deepEqual(overflow,[])
  }
  await open();await save(touch?'phone':'atlas');await check()
  await hit('#sat');await save(touch?'phone-sat':'sat')
  await hit('#basic')
  // Click on an actual map marker for the old city's eastern courtyards.
  const marker=await page.locator('#bigmap').boundingBox()
  let X=marker.x+marker.width*(.5+.842*(266+58)/1800),Y=marker.y+marker.height*(.5+.842*(195-53)/1440)
  if(touch)await page.touchscreen.tap(X,Y)
  else await page.mouse.click(X,Y)
  assert.equal(await page.innerText('#selected'),'老城小区')
  for(const i of (touch?[1,7,8]:[1,2,3,4,5,6,7,8,9,10])){
   if(i!==1)await open()
   await hit(point(i));await hit('#teleport')
   await page.waitForFunction(()=>sim.s.free&&!sim.s.pause)
   const {x,z}=await page.evaluate(()=>sim.s.orbit)
   assert(Number.isFinite(x)&&Math.hypot(x,z)>200)
   await save((touch?'portrait-':'look-')+i,300)
  }
  if(touch){
   await page.setViewportSize({width:844,height:390})
   await open();await save('landscape');await check()
   await hit(point(4));await hit('#go')
   await page.waitForFunction(()=>!sim.s.pause&&!sim.s.free&&!document.querySelector('#nav').hidden)
   assert.equal(await page.innerText('#dest'),'东南蓝道')
   await hit('#miniwrap');assert.equal(await page.getAttribute('#parkTab','aria-pressed'),'true')
   await hit('#teleport')
   await page.waitForFunction(()=>!sim.s.pause&&!sim.s.free)
   await save('drive')
   await hit('#getout')
   await page.waitForFunction(()=>sim.s.walk&&!document.getElementById("backcar").hidden)
   assert.equal(await page.innerText('[data-key=KeyS]'),'后退')
   await hit('#backcar')
   await page.waitForFunction(()=>!sim.s.walk)
  }else{
   await hit('#freeBtn')
   for(let i=1;i<=10;i++){
    await open();await hit(point(i))
    const dest=await page.innerText('#selected')
    assert.equal(await page.locator('#go').isEnabled(),true)
    await hit('#go')
    await page.waitForFunction(name=>!sim.s.pause&&!sim.s.free&&!document.querySelector('#nav').hidden&&document.querySelector('#dest').innerText===name,dest)
    await hit('#miniwrap')
    assert.equal(await page.getAttribute('#parkTab','aria-pressed'),'true')
    await hit('#teleport')
    await page.waitForFunction(()=>!sim.s.pause&&!sim.s.free)
    const [offset,kind]=await page.evaluate(()=>{const p=sim.nearest(sim.s.x,sim.s.z);return [p.d-p.road.w/2,p.road.kind]})
    assert(offset<.1,dest)
    if(i>7)assert.equal(kind,'estate')
   }
  }
  for(const i of (touch?[1,7]:[1,2,3,4,5,6,7])){
   await open();await hit(point(i));await hit('#stroll')
   await page.waitForFunction(()=>!sim.s.free&&sim.s.walk&&!sim.s.pause)
   const [x,z,carX,carZ]=await page.evaluate(()=>[sim.s.x,sim.s.z,sim.s.park.x,sim.s.park.z])
   assert(Math.hypot(x-carX,z-carZ)>3)
   await save((touch?'touch-walk-':'walk-')+i)
   await page.keyboard.down('w');await page.waitForFunction(([x,z])=>Math.hypot(sim.s.x-x,sim.s.z-z)>.85,[x,z]);await page.keyboard.up('w')
   if(touch)await hit('#backcar')
   else await page.keyboard.press('f')
   assert(await page.evaluate(([x,z])=>!sim.s.walk&&Math.hypot(sim.s.x-x,sim.s.z-z)<.5,[carX,carZ]))
  }
  console.log(touch?'触屏横竖屏':'桌面','公园图层 / 小区支路 / 标注点选 / 自由视点 / 驾车导航 / 园路步行上车通过')
  await page.close()
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
