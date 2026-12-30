import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {outlets,openWater} from './src/fountain-plan.js'
import {stalls} from './src/plaza-parking.js'
import {blocked} from './src/physics.js'
import {containsRoad} from './src/routes.js'
import {move} from './src/geom.js'
import {flower,aprons,greenBeds,square,scenes} from './src/landmark-plan.js'
import {inside} from './src/inside.js'
import {trees,yardTrees} from './src/environment.js'
import ground from './src/civic-space.js'
assert(!scenes.some(([n])=>n.includes('梨树王')))
for(const [,x,z]of square.trees)assert(!aprons.some(a=>inside(x,z,a))||greenBeds.some(b=>inside(x,z,b)))
for(const {x,z,a} of stalls())for(const u of [-1.36,0,1.36])for(const v of [-2.65,0,2.65]){
 const [s,t]=move(x,z,a,u,v)
 assert(!blocked(s,t,.32)&&!containsRoad(s,t,.55))
 assert(x<500?ground.courts.some(([p,...h])=>inside(s,t,p)&&!h.some(r=>inside(s,t,r))):
   aprons.some(p=>inside(s,t,p))&&!greenBeds.some(p=>inside(s,t,p)))
}
assert(outlets.length>=120)
for(const o of outlets)for(let j=0;j<=64;j++)assert(openWater(o.x+o.dx*j/64,o.z+o.dz*j/64))
for(const [x,z]of [...trees,...yardTrees.map(o=>o.slice(1))])assert(!ground.courts.some(([r,...h])=>inside(x,z,r)&&!h.some(v=>inside(x,z,v))))
const [file='work/play.html',out='work/plazas',quick]=process.argv.slice(2)
fs.mkdirSync(out,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--enable-unsafe-swiftshader','--no-first-run']})
const errors=[]
try{
 for(const mobile of quick?[false]:[false,true]){
  const width=mobile?390:1440
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,viewport:{width,height:mobile?844:870}})
  p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,240))})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',m=>{if(m.type()==='error'||/解码失败|沿用简化|GL_INVALID|GL_OUT_OF_MEMORY/.test(m.text())){errors.push(m.text().slice(0,900));if(errors.length<3)console.log(errors.at(-1))}})
  const tick=(n=5)=>p.evaluate(k=>new Promise(ok=>{const f=()=>k--?requestAnimationFrame(f):ok();f()}),n)
  const snap=async name=>{await tick();await p.screenshot({path:out+'/'+(mobile?'phone-':'')+name+'.jpg',quality:95})}
  const click=q=>p.locator(q)[mobile?'tap':'click']({timeout:14000})
  await p.addInitScript(()=>{
   const original=window.AudioContext
   window.AudioContext=class extends original{
    // Headless Chrome has no physical output device. Its silent sink
    // still renders native Web Audio samples. Measure the decoded signal.
    constructor(){super({sinkId:{type:'none'}});window.audioProbe=this}
    createBufferSource(){
     const node=super.createBufferSource()
     const connect=node.connect.bind(node)
     node.connect=(to,...args)=>{
      if(node.buffer?.duration>35){
       this.meter=this.createAnalyser();connect(this.meter)
      }
      return connect(to,...args)
     }
     return node
    }
   }
  })
  await p.goto(pathToFileURL(file).href+'?test&spot=1&choose')
  await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:48000})
  await click('[data-ride=car]');await click('#jt-open')
  assert(!(await p.textContent('body')).includes('梨树王'))
  await click('#landmarks button:first-child')
  await p.waitForFunction(()=>sim.scene.getObjectByName('Lihua_Blender')?.visible)
  const bounds=await p.locator('#sightActions').boundingBox()
  assert(bounds.x>=-1&&bounds.x+bounds.width<=width+1)
  await snap('controls')
  const view=async(x,z,yaw,distance,tilt,height)=>p.evaluate(v=>Object.assign(sim.s.orbit,v),{x,z,yaw,distance,tilt,height,hx:x,hz:z})
  if(!mobile){
   await p.keyboard.press('v');await snap('day')
   await view(...flower,-1.68,392,1.201,2);await snap('plan')
   await view(...flower,1.684,337,.71,4);await snap('north')
   await view(1395,-1592,1.681,174,.464,4);await snap('entrance')
   await p.keyboard.press('v')
  }
  await click('#jt-open');await click('#landmarks button:text-is("音乐喷泉")')
  await tick();await click('#musicJet')
  await p.waitForFunction(()=>sim.s.fountainSound,null,{timeout:9500})
  await snap('music')
  const phase=()=>p.evaluate(()=>sim.scene.getObjectByName('Lihua_Fountain').children[0].material.uniforms.tm.value)
  const t=await phase()
  const probe=async()=>p.evaluate(()=>[audioProbe.state,audioProbe.currentTime,sim.s.pause,sim.s.fountainSound,sim.scene.getObjectByName('Lihua_Fountain').children[0].material.uniforms.tm.value])
  console.log('clock start',await probe())
  await p.waitForTimeout(730);await tick(6)
  console.log('clock next',await probe())
  assert(t!==await phase())
  assert(await p.evaluate(()=>{
   const samples=new Float32Array(audioProbe.meter.fftSize)
   audioProbe.meter.getFloatTimeDomainData(samples)
   return samples.some(v=>Math.abs(v)>.001)
  }))
  if(!mobile){
   await p.keyboard.press('v');await snap('jets')
   await p.keyboard.press('t');await p.waitForTimeout(2000);await tick(7);await snap('dusk')
   await p.keyboard.press('t');await p.waitForTimeout(2000);await tick(7);await snap('night')
   await view(...flower,-1.719,220,.463,6);await snap('nightwide')
   await p.keyboard.press('v')
  }
  await click('#musicJet');await tick();assert(!await p.evaluate(()=>sim.s.fountainSound))
  await click('#jt-open');await click('#jt-times button:first-child')
  await click('#jt-open');await click('#jt-places button:has-text("嘉泰广场")')
  await tick(20);await snap('jtwalk')
  assert(!await p.evaluate(()=>sim.scene.getObjectByName('Lihua_Fountain').visible))
  if(!mobile){
   await p.keyboard.press('x');await p.keyboard.press('v')
   await view(95,-540,1.46,299,1.112,0);await snap('jt')
   await view(91,-532,-1.68,222,.704,3);await snap('jtfront')
  }
  await p.close()
  console.log(mobile?'mobile':'desktop',bounds,outlets.length)
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
