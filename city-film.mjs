// Capture the playable page at 30 fixed updates/sec. No video sources,
// interpolation, post lighting or changes to the scene.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {schools} from './src/satellites.js'
const [file='work/play.html',dir='work/city-frames',out='work/砀山全城漫游.mp4']=process.argv.slice(2)
const scenes=[
 [1,0,'隅子口 · 人民路',105],[5,0,'东岸绿道',84],[8,0,'道北路',90],[10,0,'老砀中 · 南门',87],
 [9,1,'新砀中 · 梨花池',93],[11,1,'古城水岸',96],[4,2,'南河栈道',105]
]
async function record(){
 fs.mkdirSync(dir,{recursive:true})
 const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
 const errors=[]
 try{
  const page=await browser.newPage({offline:true,viewport:{width:1280,height:720}})
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message.slice(0,300))})
  page.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())})
  page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|行人模型未载入/.test(m.text()))errors.push(m.text().slice(0,450))})
  await page.addInitScript(()=>{
   let jobs=[],clock
   window.requestAnimationFrame=fn=>jobs.push(fn)
   window.frame=(i=-1,count=1,spot=0)=>{
    const {s,renderer}=sim
    if(i>=0){
     const t=i/(count-1),ease=t*t*(3-2*t)
     if(spot===1||spot===8){
      if(i<43)s.pressed.add('KeyW')
      else s.pressed.delete('KeyW')
     }
     if(spot===5||spot===10)s.pressed.add('KeyW')
     if(spot===9){s.a=-1.82+.5*ease;s.pitch=-.101+.06*ease}
     if(spot===10)s.pitch=.14-.129*ease
     if(spot===11){s.a=.11+.53*ease;s.pitch=-.058+.066*ease}
     if(spot===4){s.a=.92-.7*ease;s.pitch=-.096+.035*ease}
    }
    clock=(clock||performance.now())+1000/30
    const q=jobs;jobs=[]
    for(const f of q)f(clock)
    if(i>=0)return renderer.domElement.toDataURL('image/jpeg',.954).split(',')[1]
   }
  })
  await page.goto(pathToFileURL(file).href+'?test&spot=1')
  await page.evaluate(()=>frame());await page.waitForTimeout(460)
  let id=0,previous=0
  for(const [spot,time,title,count]of scenes){
   await page.evaluate(([spot,time,walk])=>{
    document.querySelectorAll('#jt-places button')[spot-1].click()
    document.querySelectorAll('#jt-times button')[time].click()
    if(spot===9)Object.assign(sim.s,{x:walk[0],z:walk[1],a:walk[2]})
   },[spot,time,schools[0].plan.spots[4].walk])
   for(let i=0;i<(previous===time?12:64);i++)await page.evaluate(()=>frame())
   previous=time
   for(let i=0;i<count;i++){
    const data=Buffer.from(await page.evaluate(a=>frame(...a),[i,count,spot]),'base64')
    assert(data.length>15000)
    fs.writeFileSync(dir+'/'+String(id++).padStart(4,'0')+'.jpg',data)
   }
   console.log(title,id,await page.evaluate(()=>[sim.s.x,sim.s.z,sim.s.speed]))
   assert.deepEqual(errors,[])
  }
 }finally{await browser.close()}
}
if(file!=='--encode')await record()
const cn='/System/Library/Fonts/STHeiti Medium.ttc',en='/System/Library/Fonts/Supplemental/Arial.ttf'
const credit='© OpenStreetMap contributors · Overture Maps Foundation'
const filters=['drawbox=x=26:y=630:w=3:h=58:color=0xF4CF87@0.96:t=fill']
const label=(font,text,pt,x,y,c,options='')=>'drawtext=fontfile='+font+":text='"+text+"':fontsize="+pt+':x='+x+':y='+y+':fontcolor='+c+':shadowx=1:shadowy=1:shadowcolor=black@0.7'+options
filters.push(label(cn,'砀山   /   环城河漫游',17,43,630,'0xFFE6B6'))
let start=0
for(const [spot,time,name,n]of scenes){
 filters.push(label(cn,name,27,43,660,'white',":enable='between(n,"+start+","+Number(start+n-1)+")'"))
 start+=n
}
filters.push(label(en,credit,13,'w-tw-19','h-27','white@0.87'))
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const cmd=spawnSync('ffmpeg',['-nostdin','-v','error','-framerate','30','-i',dir+'/%04d.jpg','-frames:v',String(start),'-vf',filters.join(','),'-an','-c:v','libx264','-preset','medium','-crf','20','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-metadata','title=砀山 · 全城漫游','-metadata','comment=WebGL 定步长导出 · '+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',out],{stdio:'inherit'})
if(cmd.error)throw cmd.error
process.exitCode=cmd.status??1
