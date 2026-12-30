// Capture the playable page at 30 fixed updates/sec. No video sources,
// interpolation, post lighting or changes to the scene.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [file='work/play.html',dir='work/market-frames',out='work/砀山街市漫游.mp4']=process.argv.slice(2)
// First and last orbit poses [east, south, angle, distance, elevation, aim height].
const scenes=[
 [6,1,'文化街  ·  傍晚开市',111,[-135.95,31,1.52,16,.091,2.12],[-135.14,53,1.54,16,.021,1.72]],
 [6,1,'文化街  ·  街边餐车',75,[-141.46,28,2.18,7.82,.094,1.6],[-141.46,28.4,2.814,6.27,.069,1.71]],
 [7,2,'金悦城  ·  夜市入口',84,[2730,-1064,-1.66,33,.085,3.28],[2730,-1064,-1.52,21,.029,3.31]],
 [7,2,'金悦城  ·  灯下食摊',114,[2730,-1094,-1.57,18,.064,1.76],[2730.4,-1119,-1.549,18,.043,1.72]],
 [7,2,'金悦城  ·  西广场',84,[2681,-1198,-1.54,26,.08,2.15],[2681,-1218,-1.601,22,.066,2.28]],
 [7,2,'金悦城  ·  夜市全景',102,[2725,-1113,-1.43,128,.489,3.8],[2725,-1127,-1.018,177,.632,4.1]]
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
   window.frame=(i=-1,count=1,a,b)=>{
    const {s,renderer}=sim
    if(a){
     const t=i/(count-1),ease=t*t*(3-2*t)
     const [x,z,yaw,distance,tilt,height]=a.map((v,j)=>v+(b[j]-v)*(.61*t+.39*ease))
     Object.assign(s.orbit,{x,z,yaw,distance,tilt,height,hx:x,hz:z})
    }
    clock=(clock||performance.now())+1000/30
    const q=jobs;jobs=[]
    for(const f of q)f(clock)
    if(i>=0&&!sim.scene.getObjectByName(s.sight[0]).visible)throw Error('街市超出可见范围')
    if(i>=0)return renderer.domElement.toDataURL('image/jpeg',.954).split(',')[1]
   }
  })
  await page.goto(pathToFileURL(file).href+'?test&spot=1')
  await page.waitForFunction(()=>window.sim,null,{polling:120})
  await page.evaluate(()=>frame())
  await page.waitForFunction(()=>sim.scene.userData.cityReady||sim.scene.userData.cityError,null,{polling:130,timeout:60000})
  assert(await page.evaluate(()=>sim.scene.userData.cityReady))
  let id=0,previous=0
  for(const [spot,time,title,count,a,b] of scenes){
   await page.evaluate(i=>sim.s.focusLandmark(i),spot)
   for(let i=0;i<(previous===time?4:62);i++)await page.evaluate(p=>frame(-1,2,p,p),a)
   previous=time
   for(let i=0;i<count;i++){
    const data=Buffer.from(await page.evaluate(a=>frame(...a),[i,count,a,b]),'base64')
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
filters.push(label(cn,'砀山   /   实机漫游   ·   场景推绘',17,43,630,'0xFFE6B6'))
let start=0
for(const [spot,time,name,n]of scenes){
 filters.push(label(cn,name,27,43,660,'white',":enable='between(n,"+start+","+Number(start+n-1)+")'"))
 start+=n
}
filters.push(label(en,credit,13,'w-tw-19','h-27','white@0.87'))
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const cmd=spawnSync('ffmpeg',['-nostdin','-v','error','-framerate','30','-i',dir+'/%04d.jpg','-frames:v',String(start),'-vf',filters.join(','),'-an','-c:v','libx264','-preset','medium','-crf','20','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-metadata','title=砀山 · 街市漫游','-metadata','comment=WebGL 定步长导出 · '+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',out],{stdio:'inherit'})
if(cmd.error)throw cmd.error
process.exitCode=cmd.status??1
