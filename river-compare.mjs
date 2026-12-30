import {readFileSync,writeFileSync}from 'node:fs'
const images=['南区','北区'].map(zone=>['二期','三期'].map(ver=>'data:image/jpeg;base64,'+readFileSync('work/'+zone+ver+'.jpg').toString('base64')))
writeFileSync('work/compare.html',`<!doctype html><html lang="zh-CN"><meta charset=utf-8><meta name="viewport" content="width=device-width,initial-scale=1"><title>在水一方 · 同机位对照</title>
<style>
*{box-sizing:border-box}body{background:#0c2227;color:#eaf4ee;font:15px/1.6 system-ui;margin:0}main{max-width:min(1000px,110vh);margin:auto;padding:20px 16px 36px}header,footer,nav{display:flex;align-items:center;justify-content:space-between;gap:8px}
small{color:#99c9bf;letter-spacing:.09em}h1{font-size:clamp(21px,3vw,32px);line-height:1.3;letter-spacing:.06em;margin:4px 0}
button,b{font:inherit;border:0;border-radius:8px;padding:.45em 1em;background:#204047;color:inherit;cursor:pointer}
button[aria-pressed=true]{background:#a9e3ca;color:#082c2a}button:focus-visible,figure:focus-within{outline:3px solid #facc78}
figure{position:relative;aspect-ratio:4/3;overflow:hidden;border-radius:10px;margin:16px 0;--p:50%;user-select:none}
img,input,i{position:absolute;inset:0;width:100%;height:100%;margin:0}img+img{clip-path:inset(0 calc(100% - var(--p)) 0 0)}
i{left:var(--p);width:2px;background:white;box-shadow:0 0 6px #1239}
i:after{content:'◀　▶';white-space:nowrap;position:absolute;top:50%;left:1px;transform:translate(-50%,-50%);font:13px/38px system-ui;background:white;border-radius:24px;color:#15363b;padding:0 10px}
input{opacity:0;cursor:ew-resize;touch-action:pan-y}b{position:absolute;top:12px;left:12px;background:#092529df;font-size:13px;padding:4px 12px}
b+b{left:auto;right:12px;color:#a9e3ca}p{margin:6px 0 12px}footer{font-size:13px;color:#aed0cb;flex-wrap:wrap}a{color:#bffce2}
@media(max-width:480px){button{font-size:14px;padding:.45em .8em}p{font-size:14px}main{padding:16px 10px}}
</style><main><header><div><small>砀山环城漫游　/　实景精修 03</small><h1>在水一方</h1></div><nav><button>南区</button><button>北区</button></nav></header>
<figure><img alt="三期"><img alt="二期"><b>二期</b><b>三期</b><i></i><input aria-label="拖动对比二期和三期" type="range" min="0" max="100" value="50"></figure>
<p></p><footer>拖动分界线查看同机位实机画面。楼型和出入口为模型估绘。<a href="砀山环城漫游_在水一方.html">打开漫游 ↗</a></footer></main>
<script>
const pairs=${JSON.stringify(images)},buttons=document.querySelectorAll('button'),imgs=document.images,slider=document.querySelector('input')
function show(n){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',i===n))
 imgs[0].src=pairs[n][1];imgs[1].src=pairs[n][0]
 document.querySelector('p').textContent=n?'北区补通 5 段。看人民东路北侧两排商铺之间的开口，再沿中间的弯道向北看。':'南区补通 13 段。上方是人民东路接入的楼前路，下方是球场两侧弧形支路和南侧双通道。'
}
buttons.forEach((b,i)=>b.onclick=()=>show(i))
slider.oninput=()=>slider.parentElement.style.setProperty('--p',slider.value+'%')
show(0)
</script></html>`)
