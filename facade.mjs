import {build} from 'esbuild'
import fs from 'node:fs'
const gold=JSON.parse(fs.readFileSync('src/data.json')).bld.find(b=>b[4]===559)
const result=await build({stdin:{contents:`
import * as T from 'three'
import {begin,finish} from './src/geom.js'
import {goldShop,goldMaterials,goldLight} from './src/gold.js'
const p=${JSON.stringify(gold[1])}
const scene=new T.Scene(), mats=goldMaterials(false)
for(let k of ['build','solid','detail'])mats[k]=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
mats.glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
begin(mats);goldShop(p,null,true);finish(scene)
const lamp=new T.DirectionalLight(0xffe5be,1.34),sun=new T.HemisphereLight(0xd9e8ff,0xffdfc1,2)
lamp.position.set(10,18,-10);scene.add(sun,lamp)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true,canvas:document.querySelector('canvas')})
const cam=new T.OrthographicCamera(-12,12,6,-6,.1,95)
const el=id=>document.getElementById(id)
let light=.64
function render(){
 const canvas=renderer.domElement,x=canvas.clientWidth,y=canvas.clientHeight
 renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.setSize(x,y,false)
 const half=Math.max(5.94,12*y/x)
 cam.top=half;cam.bottom=-half;cam.left=-half*x/y;cam.right=-cam.left
 const angle=-Math.PI/4+el('angle').value*Math.PI/180
 const center=new T.Vector3((p[1][0]+p[2][0])/2,4.65,(p[1][1]+p[2][1])/2)
 cam.position.copy(center).add(new T.Vector3(Math.cos(angle)*40,1.45,Math.sin(angle)*40))
 cam.lookAt(center);cam.updateProjectionMatrix()
 el('read').value=Number(el('angle').value)===0?'东北正面':(el('angle').value>0?'右转 ':'左转 ')+Math.abs(el('angle').value)+'°'
 goldLight(mats,light);sun.intensity=2.1-1.56*light;lamp.intensity=1.87-1.5*light
 renderer.render(scene,cam)
}
el('angle').oninput=render;el('axis').onclick=()=>{el('angle').value=0;render()}
el('light').onclick=()=>{light=light?0:.84;el('light').innerText=light?'查看白天':'开启灯光';render()}
addEventListener('resize',render);render();document.body.dataset.ready='1'
`,resolveDir:process.cwd()},bundle:true,write:false,minify:true,format:'iife',target:'es2022',legalComments:'inline'})
const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>中国黄金 · 隅子口西南角</title><style>
*{box-sizing:border-box}body{margin:0;background:#111e28;color:#f5e6c7;font:15px system-ui,sans-serif}main{max-width:1640px;margin:auto;padding:24px 4%}header,footer{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}small{color:#d6b477;letter-spacing:.18em}h1{font:600 clamp(22px,2.4vw,38px) serif;margin:8px 0 0}p{margin:8px 0;color:#b8c7cd;line-height:1.66}canvas{display:block;width:100%;aspect-ratio:2.04;max-height:70vh;background:radial-gradient(ellipse at center 70%,#4a3728,#152631 78%);border-radius:12px;margin:14px 0}button{background:#28414c;border:0;color:#fcf2dc;font:inherit;padding:10px 16px;border-radius:7px;cursor:pointer}#axis{color:#201a14;background:#eec883}input{flex:1;min-width:120px;accent-color:#eec883}output{min-width:78px}section{display:flex;justify-content:space-around;text-align:center;margin:22px 0;border-block:1px solid #ffffff24;padding:18px 0}b{display:block;font-size:clamp(17px,2.1vw,28px)}@media(max-width:680px){main{padding:15px 3%}body{font-size:13px}canvas{aspect-ratio:1.5}button{padding:8px 10px}footer{gap:6px}}
</style><main><header><div><small>砀山 · 隅子口西南角</small><h1>中国黄金　门头正立面</h1></div><button id="light">查看白天</button></header><canvas></canvas><footer><button id="axis">正面复位</button><input aria-label="转动门面" type="range" min="-32" max="32" value="0" id="angle"><output id="read"></output></footer><section><div>左翼沿墙<b>6.40 m</b></div><div>东北向主面<b>10.48 m</b></div><div>右翼沿墙<b>6.40 m</b></div></section><p>拖动滑杆可转动视角。这是漫游中的同一组门头构件，单独展示时隐藏了楼上背景和路口设施。尺寸按照片估算，正门朝向东北 45°。</p></main><script>${result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')}</script><!--${fs.readFileSync(new URL('../LICENSE',import.meta.resolve('three')),'utf8')}--></html>`
fs.writeFileSync('work/facade.html',html)
