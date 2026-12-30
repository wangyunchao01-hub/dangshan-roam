import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--no-first-run','--ignore-gpu-blocklist']})
try{
let page=await browser.newPage({viewport:{width:1360,height:820}})
page.on('pageerror',e=>console.error('error',e.message,e.stack))
page.on('console',e=>console.log(e.type(),e.text().slice(0,600)))
await page.goto(pathToFileURL(process.env.HTML||'work/play.html').href+'?test')
await page.waitForFunction(()=>document.documentElement.dataset.ready,{},{timeout:45000})
await page.waitForTimeout(700)
async function snap(k){
 await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))))
 await page.screenshot({path:'work/'+k+'.png',timeout:45000})
}
console.log(await page.evaluate(()=>[sim.renderer.info.render,sim.s,sim.camera.position]))
for(let arg of process.argv.slice(2)){
 let [k,x,z,a,mode]=arg.split(',')
 if(x)await page.evaluate(([x,z,a,m])=>{sim.jump(+x,+z,+a);sim.s.mode=+(m||0)},[x,z,a,mode])
 if(k==='map')await page.keyboard.press('m')
 if(k==='help')await page.keyboard.press('h')
 if(k==='dusk'){await page.keyboard.press('t');await page.waitForTimeout(2400)}
 await snap(k)
}
}finally{await browser.close()}
