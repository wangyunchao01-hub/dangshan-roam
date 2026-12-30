import {chromium} from 'playwright-core'
import {pathToFileURL}from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const folder=process.argv[3]||'work/model'
fs.mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:1560,height:924},offline:true})
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,240))})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href+'?test')
 await p.waitForFunction(()=>window.sim&&document.documentElement.dataset.ready,null,{timeout:10000})
 const shot=async(n,t=295)=>{await p.waitForTimeout(t);await p.screenshot({path:folder+'/'+n+'.jpg',quality:96})}
 const jump=(...q)=>p.evaluate(q=>{sim.jump(...q);sim.s.view=0;sim.s.zoom=1;sim.s.pitch=0},q)
 const turn=(v,h=-.19,k=.572)=>p.evaluate(([v,h,k])=>{sim.s.view=v;sim.s.pitch=h;sim.s.zoom=k},[v,h,k])
 await p.waitForFunction(()=>sim.car.group.children[0].userData.blender===true,null,{timeout:15000})
 await shot('start',540)
 console.log(await p.evaluate(()=>{
  const {car}=sim
  const rows=car.wheels.map(({pivot,tyre})=>[pivot.position.toArray(),tyre.name])
  let min=[Infinity,Infinity,Infinity],max=min.map(x=>-x),tris=0
  car.group.children[0].traverse(o=>{
    if(!o.geometry)return
    o.geometry.computeBoundingBox()
    let bounds=o.geometry.boundingBox
    if(!bounds.min.toArray().every(Number.isFinite))throw Error('invalid car geometry')
    for(let i=0;i<3;i++){
     min[i]=Math.min(min[i],bounds.min.toArray()[i]+o.position.toArray()[i])
     max[i]=Math.max(max[i],bounds.max.toArray()[i]+o.position.toArray()[i])
    }
    tris+=o.geometry.index.count/3
  })
  return {min,max,rows,tris}
 }))
 await p.evaluate(()=>document.querySelector('#hud').style.display='none')
 for(const [n,v,h,k]of [['side',Math.PI/2,-.29],['front',Math.PI,-.226,.605],['rear',0,-.207,.612],['front3',2.36,-.163,.624],['rear3',.81,-.174,.624],['above',-.87,.237,.69]]){
  await turn(v,h,k);await shot(n,820)
 }
 await jump(-8,-35,1.57);await turn(-.76,-.139,.737);await shot('mall',975)
 if(await p.evaluate(()=>document.title.includes('S9T'))){
  await jump(-25,-686,Math.PI-.031);await turn(.065,-.071,1.04);await shot('gate',1060)
  await jump(-72,-687,-.031);await turn(-.62,-.139,.69);await shot('gate2',1040)
  await jump(-22,-687,Math.PI-.031);await turn(-.335,-.104,.77);await shot('entrance',975)
  await jump(-23,-687,Math.PI-.031);await turn(2.24,-.115,.648);await shot('bonnet',975)
  await jump(-27,-688,Math.PI-.031);await turn(-.18,-.094,.795)
 }
 await p.evaluate(()=>sim.s.sunset=true);await shot('evening',2600)
 await turn(-.746,-.198,.662);await shot('lamp',1050)
 assert.deepEqual(errors,[])
}finally{await b.close()}
