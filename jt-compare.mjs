// Render the same subjects, distances, shot lengths and lenses in each local
// version. A separate camera tracks each subject; gameplay animates all motion.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const [source,folder,mode='film']=process.argv.slice(2)
const fast=mode==='check'
fs.mkdirSync(folder,{recursive:true})
const b=await chromium.launch({channel:'chrome',headless:true,args:['--ignore-gpu-blocklist','--no-first-run']})
const errors=[]
try{
 const p=await b.newPage({viewport:{width:800,height:768},offline:true})
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
 p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|行人模型未载入/.test(m.text()))errors.push(m.text().slice(0,450))})
 await p.addInitScript(()=>{
   let jobs=[],clock
   window.requestAnimationFrame=f=>jobs.push(f)
   window.next=(shot,i,n)=>{
    const {s,scene,renderer,camera,car}=sim
    const t=i/(n-1),ease=t*t*(3-2*t)
    if(!clock){
     clock=performance.now()
     if(shot<2)Object.assign(s,shot===0?{x:220,z:-536.5}:{x:241,z:-556})
    }
    if(shot===3&&i>=0){
      if(i<36)s.pressed.add('KeyW');else s.pressed.delete('KeyW')
    }
    clock+=1000/30
    const q=jobs; jobs=[]
    for(const f of q)f(clock)
    if(i<0)return null
    let subject,targetY,offset=[],lens=35
    if(shot<2){
      const group=scene.getObjectByName('嘉泰广场 · 骨骼行人')
      subject=group.children.find(o=>o.visible&&Math.abs(o.scale.y-(shot===0?1.040:1.060))<.00065&&o.name.endsWith(shot===0?'hiker':'dog-walker')&&o.position.x>218&&o.position.x<246)
      if(!subject)throw Error('missing walker '+shot+' '+i)
      targetY=1.035
      offset=shot===0?[.7,1.19,4.24]:[-1.93,1.24,4.17]
    }else if(shot===2){
      subject=scene.getObjectByName('宴嬉路 · 双向车流').children.find(o=>o.name.endsWith(' · 18'))
      if(!subject?.visible)throw Error('missing car')
      const a=.31+.85*ease
      offset=[8.75*Math.cos(a),1.73,-8.75*Math.sin(a)]
      targetY=.87;lens=39
    }else{
      subject=car.group
      const a=-.18-1.07*ease
      offset=[9.45*Math.sin(a),1.56+1.06*Math.sin(t*Math.PI),9.45*Math.cos(a)]
      targetY=.9;lens=38
    }
    const pt=subject.position
    const pos=pt.clone().set(...offset)
    camera.position.copy(shot<2?pos.add(pt):subject.localToWorld(pos))
    camera.fov=lens;camera.updateProjectionMatrix();camera.lookAt(pt.x,targetY,pt.z)
    renderer.render(scene,camera)
    return renderer.domElement.toDataURL('image/jpeg',.954).split(',')[1]
   }
 })
 let index=0
 for(let [shot,spot,count] of [[0,5,120],[1,4,90],[2,6,105],[3,6,135]]){
  await p.goto(pathToFileURL(source).href+'?test&spot='+spot)
  const frame=i=>p.evaluate(args=>next(...args),[shot,i,count])
  await frame(-1)
  await p.waitForTimeout(380)
  for(let i=0;i<11;i++)await frame(-1)
  for(const i of (fast?[0,Math.floor(count/2),count-1]:Array.from({length:count},(_,i)=>i))){
    let bytes=Buffer.from(await frame(i),'base64')
    assert.ok(bytes.length>15000)
    fs.writeFileSync(folder+'/'+String(index++).padStart(4,'0')+'.jpg',bytes)
  }
  assert.deepEqual(errors,[])
  console.log('shot',shot+1,'frames',index)
 }
}finally{await b.close()}
