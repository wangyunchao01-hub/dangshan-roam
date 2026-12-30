// Capture a full cycle using the game's own animation clock and embedded track.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {flower} from './src/landmark-plan.js'
const [file='work/play.html',dir='work/fountain-frames',out='work/梨花广场·音乐喷泉实机.mp4']=process.argv.slice(2)
const fps=30,frames=40*fps
async function record(){
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
 const errors=[]
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.on('pageerror',e=>errors.push(e.message.slice(0,250)))
  page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|载入失败/.test(m.text()))errors.push(m.text().slice(0,176))})
  await page.addInitScript(({fps,flower})=>{
   let jobs=[]
   window.requestAnimationFrame=fn=>jobs.push(fn)
   window.frame=i=>{
    const {s,renderer,scene}=sim,t=Math.max(0,i/fps)
    const smooth=(a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
    const turn=smooth(0,40),low=smooth(3,24),rise=smooth(27,40)
    const yaw=1.24+.047*t+1.95*turn
    const tilt=.88-.67*low+.495*rise
    const push=smooth(13,25)-rise
    const distance=329-108*smooth(0,13)-108*push+26*rise
    const x=flower[0]-37*push*Math.cos(yaw),z=flower[1]-37*push*Math.sin(yaw)
    Object.assign(s.orbit,{x,z,yaw,distance,tilt,height:6,hx:x,hz:z})
    if(i===fps*12||i===fps*21)document.querySelectorAll('#jt-times button')[t===12?1:2].click()
    const q=jobs;jobs=[]
    for(const f of q)f(t*1000)
    if(i<0)return
    const root=scene.getObjectByName('Lihua_Fountain')
    const phase=root.children[0].material.uniforms.tm.value
    if(!root.visible||Math.abs(phase-t)>.0001||!scene.getObjectByName('Lihua_Blender').visible)
     throw Error('time or model mismatch at '+t+' / '+phase)
    for(let pass=0;pass<3;pass++){
     if(renderer.getContext().isContextLost())throw Error('Context loss at frame '+i)
     if(pass)renderer.render(scene,sim.camera)
     const jpg=renderer.domElement.toDataURL('image/jpeg',.966).split(',')[1]
     if(jpg?.length>16000)return jpg
    }
    throw Error('Empty frame '+i)
   }
  },{fps,flower})
  await page.goto(pathToFileURL(file).href+'?test&spot=1')
  await page.evaluate(()=>{frame(-1);sim.s.focusLandmark(0);frame(-1)})
  await page.waitForFunction(()=>sim.scene.getObjectByName('Lihua_Blender')?.children.length>0,null,{polling:90,timeout:25000})
  await page.evaluate(()=>frame(-1))
  for(let i=0;i<frames;i++){
   const data=Buffer.from(await page.evaluate(i=>frame(i),i),'base64')
   assert(data.length>12000)
   fs.writeFileSync(dir+'/'+String(i).padStart(4,'0')+'.jpg',data)
   if(i%90===0)console.log(i,Date.now())
   assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
}
if(file!=='--encode')await record()
const cn='/System/Library/Fonts/STHeiti Medium.ttc',en='/System/Library/Fonts/Supplemental/Arial.ttf'
const credit='© OpenStreetMap contributors · Overture Maps Foundation'
const filters=['drawbox=x=26:y=630:w=3:h=58:color=0xF4CF87@0.96:t=fill']
const label=(font,text,pt,x,y,c,options='')=>'drawtext=fontfile='+font+":text='"+text+"':fontsize="+pt+':x='+x+':y='+y+':fontcolor='+c+':shadowx=1:shadowy=1:shadowcolor=black@0.7'+options
filters.push(label(cn,'砀山   /   三维漫游',17,43,630,'0xFFE6B6'))
filters.push(label(cn,'梨花广场  ·  音乐喷泉',27,43,660,'white'))
filters.push(label(en,credit,13,'w-tw-19','h-27','white@0.87'))
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const cmd=spawnSync('ffmpeg',['-nostdin','-v','error','-framerate','30','-i',dir+'/%04d.jpg','-i','src/fountain.mp3','-t','40','-vf',filters.join(','),'-c:a','aac','-b:a','160k','-ar','48000','-c:v','libx264','-preset','medium','-crf','18','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-metadata','title=砀山 · 梨花广场音乐喷泉','-metadata','comment=WebGL 定步长导出 · '+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',out],{stdio:'inherit'})
if(cmd.error)throw cmd.error
process.exitCode=cmd.status??1
