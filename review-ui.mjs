import {chromium} from 'playwright-core'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'
const b=await chromium.launch({channel:'chrome',headless:true,args:['--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--no-first-run']})
try{
 const errors=[]
 const p=await b.newPage({viewport:{width:1500,height:880},offline:true})
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('request',r=>{if(r.url().startsWith('http'))errors.push(r.url())})
 await p.goto(pathToFileURL(process.argv[2]||'work/play.html').href)
 await p.waitForFunction(()=>document.documentElement.dataset.ready)
 const snap=async n=>{await p.waitForTimeout(750);await p.screenshot({path:'work/'+n+'.jpg',quality:94})}
 await snap('初始')
 await p.keyboard.press('k');await snap('校准')
 await p.fill('#addr','67');await p.press('#addr','Enter')
 assert.match(await p.innerText('#picked'),/D86/)
 await p.click('#changes');await p.click('#focusSite');await snap('占路')
 await p.click('#go3');await snap('近景')
 await p.click('#surveyBtn');await p.click('#driveSite');await snap('驾车')
 await p.keyboard.press('k');await p.click('#walkSite');await snap('步行')
 await p.keyboard.press('k');await p.click('#replay')
 await p.setViewportSize({width:390,height:844})
 await p.click('#surveyBtn');await snap('手机')
 assert(await p.locator('#study aside').evaluate(el=>el.scrollTop===0&&el.getBoundingClientRect().bottom<=innerHeight+1))
 await p.click('#reviewBack')
 assert(!await p.isVisible('#study'))
 assert.deepEqual(errors,[])
 console.log('UI ok')
}finally{await b.close()}
