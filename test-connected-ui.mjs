import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
const [file='work/play.html',dir='work/connected']=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 for(const mobile of [false,true]){
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,viewport:mobile?{width:390,height:844}:{width:1440,height:900}})
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('console',e=>{if(e.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(e.text()))errors.push(e.text().slice(0,280))})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  const click=async s=>p.locator(s)[mobile?'tap':'click']()
  const shot=async name=>{await p.waitForTimeout(530);await p.screenshot({path:dir+'/'+(mobile?'touch-':'')+name+'.jpg',quality:94})}
  const frames=async(n=3)=>p.evaluate(n=>new Promise(resolve=>{const f=()=>n--?requestAnimationFrame(f):resolve();f()}),n)
  await p.goto(pathToFileURL(file).href+'?test&spot=1')
  await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:48000})
  await frames()
  if(mobile)await click('#alumni');else await p.keyboard.press('y')
  await p.waitForFunction(()=>sim.s.orbit.distance>4000&&sim.s.orbit.x===1240)
  await frames(6);await shot('overview')
  const visible=await p.evaluate(()=>[...document.querySelectorAll('#overviewRoute button')].map(el=>{
    const {left,top,width,height}=el.getBoundingClientRect()
    return [el.innerText,document.elementFromPoint(left+width/2,top+height/2)?.closest('button')===el,left,top]
  }))
  console.log(visible)
  assert(visible.length===19&&visible.every(b=>b[1])&&['一小','四中','五中','实小','西关小学','六中','古城小学','砀师附小','三小','文化街','金悦城夜市'].every(n=>visible.some(([t])=>n===t)))
  assert(await p.evaluate(()=>['砀山中学 · 老校区','砀山中学 · 新校区','砀山第二中学 · 老校区','砀山第二中学 · 新校区'].every(t=>sim.scene.getObjectByName(t).visible)))
  // A marker focuses the same scene. The old camera would hit the western
  // edge of each campus instead of allowing a pan back toward the city.
  const start=await p.evaluate(()=>[sim.s.x,sim.s.z])
  for(const [name,x] of [['老砀中',1396],['新砀中',3907],['一小',2079],['四中',2342],['五中',1493.5],['实小',-360],['西关小学',-1105],['六中',-121],['古城小学',-437],['砀师附小',-434],['三小',1870]]){
   await click('#overviewRoute button:text-is("'+name+'")')
   await p.waitForFunction(x=>Math.abs(sim.s.orbit.x-x)<.2,x)
   assert.deepEqual(await p.evaluate(()=>[sim.s.x,sim.s.z]),start)
   if(!mobile&&x>0){
    await p.keyboard.down('a')
    try{await p.waitForFunction(x=>sim.s.orbit.x<x,x-535)}finally{await p.keyboard.up('a')}
    console.log('从'+name+'向西移出原边界',await p.evaluate(()=>sim.s.orbit.x))
   }
   await click('#overviewBtn')
   await p.waitForFunction(()=>sim.s.orbit.distance>4000&&sim.s.orbit.x===1240)
  }
  await click('#miniwrap');await shot('map')
  assert.equal(await p.locator('#worldTab').getAttribute('aria-pressed'),'true')
  await click('#sat');await shot('sat');await click('#basic')
  await click('#campuses button:nth-child(2)');await click('#schoolGuide');await frames()
  assert.match(await p.innerText('#dest'),/老砀中/)
  assert(await p.evaluate(()=>sim.s.x<0&&sim.s.x> -66))
  await click('#cancel');await click('#miniwrap')
  await click('#campuses button:first-child');await click('#schoolGuide');await frames()
  assert.match(await p.innerText('#dest'),/新砀中/)
  assert.match(await p.innerText('#remain'),/4\.8/)
  await click('#cancel');await click('#alumni');await p.waitForTimeout(650)
  if(mobile){
   await p.setViewportSize({width:844,height:390});await frames(5);await shot('wide')
   assert(await p.evaluate(()=>[...document.querySelectorAll('#overviewRoute button')].every(b=>{
    const {left,top,width,height}=b.getBoundingClientRect()
    return document.elementFromPoint(left+width/2,top+height/2)?.closest('button')===b
   })),'横屏全城校名与操作按钮重叠')
   await click('#miniwrap');await shot('wide-map');await click('#where')
   await click('#runSchools');await frames()
   assert(await p.evaluate(()=>sim.s.cruise.school))
   await click('#trip')
   assert(await p.evaluate(()=>!sim.s.cruise))
  }else{
   await click('#runSchools')
   for(const [m,name] of [[810,'city'],[905,'junction'],[1060,'first'],[1430,'old'],[1810,'out'],[2890,'middle'],[4210,'new'],[4460,'avenue'],[4835,'arrival']]){
    const a=await p.evaluate(m=>{
     const {s,step}=sim,keys=new Set()
     for(let i=0;i<70000&&s.cruise&&s.dist<m;i++)step(s,keys,1/120)
     s.cam=s.a
     return [s.x,s.z,s.dist,s.impact]
    },m)
    console.log(name,a)
    assert(!a[3]&&a[2]>Math.min(m-1,4817))
    await frames();await shot(name)
   }
   assert(await p.evaluate(()=>!sim.s.cruise&&sim.s.x>3800&&sim.s.speed===0))
   await click('#miniwrap');await click('#homeGuide');await frames()
   assert.match(await p.innerText('#dest'),/隅子口/)
   await click('#cancel')
  }
  await p.close()
  assert.deepEqual(errors,[])
 }
}finally{await b.close()}
