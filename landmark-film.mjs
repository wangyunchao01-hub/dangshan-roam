// Capture the playable page at 30 fixed updates/sec. No video sources,
// interpolation, post lighting or changes to the scene.
import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import fs from 'node:fs'
import assert from 'node:assert/strict'

const [file='work/play.html',dir='work/landmark-frames',out='work/砀山地标漫游.mp4']=process.argv.slice(2)
// Names match the landmark menu. The player and traffic use normal scene time.
// Interpolate the camera on a 3D orbit, stopping at each marked location.
const five=process.argv.includes('--five')
const scenes=five?[
 [0,0,'梨花广场 · 采光顶',90,[-2.04,229,.72],[-1.69,204,.44]],
 [1,0,'北关牌楼 · 石雕与斗拱',75,[3.035,21,-.197],[3.15,18.25,-.23]],
 [2,0,'梨王阁 · 回廊与飞檐',75,[-.043,58,-.14],[-.108,53,-.139]],
 [3,0,'万达广场 · 金属幕墙',75,[.707,96,.098],[.914,84,.065]],
 [4,0,'砀山南站 · 正立面',75,[2.18,136,.122],[2.087,117,.098]],
 [0,1,'梨花广场 · 暮色',90,[-1.956,212,.452],[-1.516,188,.365]]
]:[
 [0,0,'梨花广场 · 五瓣主楼',90,[-2.08,254,.77],[-1.67,212,.44]],
 [1,0,'北关牌楼',45,[3.065,22,-.197],[3.16,19.2,-.216]],
 [2,0,'梨王阁 · 临水叠石',54,[-.036,55,-.139],[-.127,52,-.148]],
 [3,0,'万达广场',45,[.72,95,.122],[.925,84,.091]],
 [4,0,'砀山南站',54,[2.47,126,.129],[2.3,108,.092]],
 [5,0,'梨花广场 · 音乐喷泉',51,[-1.88,144,.21],[-1.714,129,.163]],
 [6,1,'文化街 · 小吃街',51,[1.52,19,.08],[1.54,12,.05]],
 [0,1,'梨花广场 · 日落',90,[-1.967,232,.514],[-1.48,206,.4]]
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
   window.frame=(i=-1,count=1,a=[],b=[])=>{
    const {s,renderer}=sim
    if(i>=0){
     const t=i/(count-1),ease=t*t*(3-2*t)
     const [yaw,distance,tilt]=a.map((u,j)=>u+(b[j]-u)*(.55*t+.45*ease))
     Object.assign(s.orbit,{yaw,distance,tilt})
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
  for(const [spot,time,title,count,a,b]of scenes){
   await page.evaluate(([spot,time])=>{
    document.querySelectorAll('#landmarks button')[spot].click()
    document.querySelectorAll('#jt-times button')[time].click()
   },[spot,time])
   for(let i=0;i<(previous===time?6:64);i++)await page.evaluate(()=>frame())
   if(spot<5){
    const name=['Lihua','NorthGate','Liwang','Wanda','SouthStation'][spot]
    await page.waitForFunction(k=>sim.scene.getObjectByName(k+'_Blender')?.children.length>0,name,{polling:80,timeout:12000})
    await page.evaluate(()=>frame())
    assert(await page.evaluate(k=>sim.scene.getObjectByName(k+'_Blender').visible,name))
   }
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
filters.push(label(cn,'砀山   /   三维漫游',17,43,630,'0xFFE6B6'))
let start=0
for(const [spot,time,name,n]of scenes){
 filters.push(label(cn,name,27,43,660,'white',":enable='between(n,"+start+","+Number(start+n-1)+")'"))
 start+=n
}
filters.push(label(en,credit,13,'w-tw-19','h-27','white@0.87'))
filters.push('scale=in_range=full:out_range=tv:out_color_matrix=bt709','format=yuv420p')
const cmd=spawnSync('ffmpeg',['-nostdin','-v','error','-framerate','30','-i',dir+'/%04d.jpg','-frames:v',String(start),'-vf',filters.join(','),'-an','-c:v','libx264','-preset','medium','-crf','18','-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709','-movflags','+faststart','-metadata','title=砀山 · 梨花广场与城市地标','-metadata','comment=WebGL 定步长导出 · '+credit+' · ODbL 1.0 · East Asian Buildings / CNBH CC BY 4.0 · Contains modified Copernicus Sentinel data 2026',out],{stdio:'inherit'})
if(cmd.error)throw cmd.error
process.exitCode=cmd.status??1
