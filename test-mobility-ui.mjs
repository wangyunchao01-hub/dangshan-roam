import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {arches} from './src/arches.js'
import {onCourse} from './src/navigation-water.js'
const [file='work/play.html',dir='work/mobility']=process.argv.slice(2)
mkdirSync(dir,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 for(const mobile of [false,true]){
  const p=await b.newPage({offline:true,isMobile:mobile,hasTouch:mobile,deviceScaleFactor:1,viewport:mobile?{width:390,height:844}:{width:1280,height:720}})
  p.setDefaultTimeout(30000)
  p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
  p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  p.on('console',e=>{if(e.type()==='error'||/GL_INVALID|GL_OUT_OF_MEMORY/.test(e.text()))errors.push(e.text().slice(0,280))})
  const frames=(count=3)=>p.evaluate(n=>new Promise(ok=>{const next=()=>n--?requestAnimationFrame(next):ok();next()}),count)
  const shot=async name=>{await frames();await p.screenshot({path:dir+'/'+(mobile?'m-':'')+name+'.jpg',quality:94})}
  const click=async selector=>p.locator(selector)[mobile?'tap':'click']()
  const open=async q=>{
   await p.goto(pathToFileURL(file).href+q)
   await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000})
   assert(await p.locator('#depart').isVisible())
   assert.equal(await p.locator('#rides button').count(),5)
   assert.deepEqual(await p.locator('#rides b').allTextContents(),['汽车','自行车','摩托车','快艇','游船'])
   assert(!/享界|S9T/.test(await p.locator('#instructions').textContent()))
  }
  await open(mobile?'':'?test&spot=1&choose')
  await shot('pick')
  if(mobile){
   await click('[data-ride=speedboat]');await shot('boat');await click('#autoBoat');await frames()
   assert(await p.locator('#trip').isVisible())
   await click('#trip');await click('#switchRide');await click('[data-ride=bike]');await shot('bike')
   await p.reload();await p.waitForFunction(()=>document.documentElement.dataset.ready,null,{timeout:60000})
   assert(await p.locator('#depart').isVisible())
  }else{
   // Measure the actual triangulated vault. Cast vertical lines through
   // the two passing lanes and centre, including the middle of the barrel.
   const samples=arches.flatMap(b=>[-5,-3,0,3,5].flatMap(u=>[-9,0,9].map(v=>[...b.at(u,v,b.vault(u)),b.name])))
   const results=await p.evaluate(pts=>{
    const hits=pts.map(()=>[])
    for(const o of sim.scene.children){
     if(!o.isMesh||o.isInstancedMesh||!o.geometry.index||!['ground','road','paint','paving','build','solid','beyond','lawn','districtLand'].includes(o.name))continue
     const {geometry:g}=o,p=g.attributes.position.array,indices=g.index.array,r=g.boundingSphere
     for(const [k,[x,y,z]] of pts.entries()){
      if(r&&(r.center.x-x)**2+(r.center.z-z)**2>r.radius**2)continue
      for(let i=0;i<indices.length;i+=3){
       const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3
       const u=p[b]-p[a],v=p[b+2]-p[a+2],s=p[c]-p[a],t=p[c+2]-p[a+2],d=u*t-v*s
       if(Math.abs(d)<1e-7)continue
       const q=((x-p[a])*t-(z-p[a+2])*s)/d,w=((z-p[a+2])*u-(x-p[a])*v)/d
       if(q<-.00001||w<-.00001||q+w>1.00001)continue
       const h=p[a+1]*(1-q-w)+p[b+1]*q+p[c+1]*w
       if(h> -1.21)hits[k].push([h,o.name])
      }
     }
    }
    return hits.map(a=>a.sort((p,q)=>p[0]-q[0])[0])
   },samples)
   const fails=results.map((h,i)=>[h,samples[i]]).filter(([h,q])=>!h||Math.abs(h[0]-q[1])>.012)
   console.log('vault',samples.length,'fail',fails.length, fails.slice(0,3))
   assert.equal(fails.length,0)
   for(const id of ['bike','moto','car','launch','speedboat']){
    if(id!=='bike')await click('#switchRide')
    await click('[data-ride='+id+']')
    await frames()
    assert(await p.evaluate(id=>sim.s.transport===id&&(id==='car'?sim.car.group:sim.scene.getObjectByName(id)).visible,id))
    await p.evaluate(()=>{sim.s.view=-1.05;sim.s.pitch=-.115;sim.s.zoom=.6; for(let k=0;k<50;k++)sim.step(sim.s,new Set(['KeyW']),.008)})
    await frames(7);await shot(id)
    console.log(id,await p.evaluate(()=>[sim.s.x,sim.s.z,sim.s.speed,sim.s.impact]))
   }
   await click('#autoBoat');await frames();assert(await p.evaluate(()=>sim.s.cruise?.water));await click('#trip')
   await p.keyboard.press('v')
   for(const [j,d]of [12.45,841.2,1683.75,2529.45].entries()){
    for(const gap of [26,0]){
     await p.evaluate(([x,z,a])=>Object.assign(sim.s,{x,z,a,cam:a,view:0,speed:0,pitch:0,zoom:1}),onCourse(d-gap))
     await shot('bridge'+j+'-'+gap)
    }
   }
   await p.keyboard.press('f');await frames()
   assert(await p.evaluate(()=>sim.s.transport==='car'&&!sim.s.walk))
   for(const [i,arch] of arches.entries()){
    const [x,,z]=arch.at(-26,2.7,0)
    await p.evaluate(([x,z,a])=>sim.jump(x,z,a),[x,z,arch.a]);await shot('deck'+i)
   }
   await p.keyboard.press('v')
   for(const j of [15,16]){
    await click('#jt-open');await click('#jt-places button:nth-child('+j+')');await frames(6);await shot('gate'+j)
   }
   await click('#alumni');await p.waitForFunction(()=>sim.s.orbit.distance>4000)
   for(const [name,x]of [['新二中',-1498.5],['老二中',-1300.5]]){
    await click('#overviewRoute button:text-is("'+name+'")')
    await p.waitForFunction(x=>sim.s.orbit.x===x,x)
    await shot('aerial'+name);await click('#overviewBtn');await p.waitForFunction(()=>sim.s.orbit.distance>4000)
   }
   await click('#runSecond');await frames()
   assert(await p.evaluate(()=>sim.s.cruise?.second))
   console.log('second',await p.evaluate(()=>{const s=sim.s,keys=new Set();for(let i=0;i<120000&&s.cruise;i++)sim.step(s,keys,.009);return [s.completed,s.x,s.z]}))
   await shot('second')
   assert(await p.evaluate(()=>Math.abs(sim.s.x+1218)<7&&Math.abs(sim.s.z+1261)<7))
  }
  await p.close()
 }
 assert.deepEqual(errors,[])
}finally{await b.close()}
