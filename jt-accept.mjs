import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [file='work/jt-preview.html',dir='work/jt-tests']=process.argv.slice(2)
fs.mkdirSync(dir,{recursive:true})
const url=pathToFileURL(file).href
const errors=[]
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 for(const mobile of [false,true]){
  const type=mobile?'mobile':'desktop'
  const p=await browser.newPage({offline:true,viewport:mobile?{width:390,height:844}:{width:1280,height:720},hasTouch:mobile,isMobile:mobile})
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,150))})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|行人模型未载入/.test(m.text())){errors.push(m.text().slice(0,1150));if(errors.length<4)console.error(errors.at(-1))}})
  const ready=()=>p.waitForFunction(()=>document.documentElement.dataset.ready==='true')
  const shot=id=>p.screenshot({path:dir+'/'+type+'-'+id+'.jpg',quality:92})
  const visible=selector=>p.locator(selector).waitFor({state:'visible',timeout:8000})
  const press=k=>p.keyboard.press(k)
  const hit=selector=>mobile?p.tap(selector):p.click(selector)
  await p.goto(url);await ready();await visible('#backcar')
  assert.equal(await p.locator('#jt-open span').innerText(),'晴天')
  assert.equal(await p.locator('#jt-places button').count(),6)
  await shot('start')
  await hit('#jt-open');await shot('menu')
  assert.match(await p.locator('#jt-quality').innerText(),mobile?/^轻量/:/^高清/)
  await hit('#jt-times button:nth-child(2)')
  assert.equal(await p.locator('#jt-open span').innerText(),'日落')
  await hit('#jt-open');await hit('#jt-places button:nth-child(3)')
  await hit('#jt-open')
  await Promise.all([p.waitForURL('**?quality='+(mobile?'high':'lite')+'&spot=3&time=1'),hit('#jt-quality')])
  await ready();await visible('#backcar')
  assert.equal(await p.locator('#jt-open span').innerText(),'日落')
  assert.match(await p.locator('#jt-quality').textContent(),mobile?/^高清/:/^轻量/)
  await shot('switch')
  console.log(type,'直开、时段、站点、切换画质保留站点和日落通过')
  if(mobile){
   await hit('#jt-open');await hit('#jt-places button:nth-child(6)')
   await visible('#getout');await shot('drive')
   await hit('#getout');await visible('#backcar');await hit('#backcar');await visible('#getout')
   await p.setViewportSize({width:844,height:390})
   await hit('#jt-open');await shot('landscape');await hit('#jt-places button:first-child');await visible('#backcar')
   await p.close(); continue
  }
  await p.goto(url+'?test');await ready()
  await p.waitForFunction(()=>sim.scene.getObjectByName('嘉泰广场 · 骨骼行人')?.children.some(o=>o.visible))
  const guarded=await p.evaluate(()=>{
    const people=sim.scene.getObjectByName('嘉泰广场 · 骨骼行人')
    return people.children.some(o=>o.visible&&sim.s.pedestrianBlocked(o.position.x,o.position.z))
  })
  assert.ok(guarded,'嘉泰步行时未检测到行人避让范围')
  const state=()=>p.evaluate(()=>{let {x,z,a,speed,night,sunset,walk,free}=sim.s;return{x,z,a,speed,night,sunset,walk,free}})
  const entry=await state()
  assert.ok(entry.walk&&!entry.free&&entry.x===100&&entry.z===-451)
  await p.keyboard.down('w');await p.waitForFunction(()=>sim.s.x>101.1);await p.keyboard.up('w')
  await press('t');assert.ok((await state()).sunset);await press('t');assert.ok((await state()).night)
  await press('t');assert.ok(!(await state()).sunset&&!(await state()).night)
  await press('x');assert.ok((await state()).free);await press('x')
  await press('m');await visible('#mapPanel');await press('Escape')
  await press('k');await visible('#study');const x=(await state()).x;await press('6');assert.equal((await state()).x,x);await press('Escape')
  await press('h');await visible('#instructions');await press('Escape')
  await press('v');assert.ok(await p.locator('#hud').isHidden());await press('v')
  for(let i=1;i<7;i++){await press(''+i);assert.equal((await state()).walk,i!==6)}
  await p.waitForFunction(()=>sim.scene.getObjectByName('宴嬉路 · 双向车流').children.filter(o=>o.visible).length>=2)
  const before=await state()
  await press('f');assert.ok((await state()).walk);await press('f');assert.ok(!(await state()).walk)
  await p.keyboard.down('w');await p.waitForFunction(()=>sim.s.speed>3&&sim.s.x>182);await p.keyboard.up('w')
  const after=await state();assert.ok(after.x>before.x+1)
  await p.keyboard.down('Space');await p.waitForFunction(()=>sim.s.speed===0);await p.keyboard.up('Space')
  console.log('行人骨骼、步行、自由镜头、地图、校准、隐藏界面、六站、车流、上下车、试驾刹停通过',before.x,after.x)
  await p.close()
 }
 assert.deepEqual(errors,[])
 console.log('无网络请求、页面异常或着色器报错')
}finally{await browser.close()}
