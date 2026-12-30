"""Usage: python comparison.py old-pair.html output.html"""
from pathlib import Path
from sys import argv
import re, base64
old=re.findall('data:image/jpeg;base64,([^"]+)',Path(argv[1]).read_text())[1]
new=base64.b64encode(Path('work/修复后.jpg').read_bytes()).decode()
template="""<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>帝景水岸 · 同机位对照</title><style>
*{box-sizing:border-box}body{margin:0;background:#0e2429;color:#f4f2e8;font:16px/1.65 system-ui,sans-serif}main{max-width:1560px;margin:auto;padding:24px 3%}header,nav,footer{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}h1{font-size:clamp(22px,2.1vw,36px);margin:0}small{letter-spacing:.15em;font-size:12px;color:#92d5bf}button,a{font:inherit;text-decoration:none;border:none;background:#233f45;color:#edf9f3;padding:6px 15px;border-radius:8px;cursor:pointer}button[aria-pressed=true],a{color:#0d312a;background:#9de0c8}figure{margin:18px auto 10px;position:relative;overflow:hidden;border-radius:10px;aspect-ratio:1800/962;cursor:ew-resize;touch-action:pan-y;user-select:none;--pos:50%}img{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}#forwards{clip-path:inset(0 0 0 var(--pos))}i{position:absolute;top:0;bottom:0;left:var(--pos);width:2px;background:white}i:before{position:absolute;content:"↔";top:50%;left:1px;transform:translate(-50%,-50%);background:#112f33;border:2px solid;border-radius:50%;text-align:center;width:36px;line-height:36px;font-style:normal}b{position:absolute;top:10px;left:10px;background:#102a31ea;border-radius:6px;padding:4px 10px;font-size:14px}b:last-child{left:auto;right:10px;color:#acedd2}input{width:100%;height:22px;accent-color:#9de0c8;cursor:pointer}section{display:grid;grid-template-columns:repeat(3,1fr);gap:4%;margin:20px auto;border-top:1px solid #335056;padding-top:14px}strong{font-size:19px;color:#b8efd7}p,footer{font-size:14px;color:#bfd1d2;margin:4px 0}footer{padding-bottom:10px}nav{gap:6px}@media(max-width:780px){section{display:block}article{padding-bottom:12px}button{font-size:14px;padding:5px 12px}main{padding-top:14px}b{font-size:12px}}
</style><main><header><div><small>砀山环城漫游　 /　 实景精修 01</small><h1>帝景水岸 · 同机位对照</h1></div><nav><button data-pos="100">修复前</button><button data-pos="50">左右对照</button><button data-pos="0">修复后</button></nav></header>
<figure><img alt="道路校准预览版" src="data:image/jpeg;base64,__OLD__"><img id="forwards" alt="实景精修第一版" src="data:image/jpeg;base64,__NEW__"><i></i><b>修复前</b><b>修复后</b></figure>
<input type="range" min="0" max="100" value="50" aria-label="修复前画面占比">
<footer>横向拖动画面或滑杆，查看左侧沿街楼、中央交叉口和右下斜路。<a href="砀山环城漫游_帝景水岸精修.html">打开漫游　↗</a></footer>
<section><article><strong>沿街两栋楼</strong><p>西段 D47 补齐凹口，占地从 808.4 ㎡ 调整到 966.8 ㎡。东段 D28 去除突出的窄条，沿街转角单独建模。</p></article><article><strong>交叉口和斜路</strong><p>样区内原来覆盖车道的绿地和铺装约 2,561 ㎡，重做边界后为 0 ㎡。楼间支路和人行道沿同一组边线生成。</p></article><article><strong>21 栋逐楼估算</strong><p>样板楼与车道的最小净距为 1.36 米。楼高依据 2020 年遥感数据估算。进入漫游按 K 查看各楼长宽、估算体积和净距。</p></article></section>
</main><script>
const f=document.querySelector('figure'),s=document.querySelector('input'),[l,r]=f.querySelectorAll('b'),buttons=document.querySelectorAll('button');
function show(x){s.value=x; x=+s.value;f.style.setProperty('--pos',x+'%');l.hidden=x<20;r.hidden=x>80;f.querySelector('i').hidden=!x||x===100;for(let b of buttons)b.setAttribute('aria-pressed',x==b.dataset.pos)}
for(let b of buttons)b.onclick=()=>show(b.dataset.pos)
s.oninput=()=>show(s.value)
function move(e){let a=f.getBoundingClientRect();show(100*(e.clientX-a.left)/a.width)}
f.onpointerdown=e=>{f.setPointerCapture(e.pointerId);move(e)}
f.onpointermove=e=>{if(f.hasPointerCapture(e.pointerId))move(e)}
show(50)
</script></html>"""
Path(argv[2]).write_text(template.replace('__OLD__',old).replace('__NEW__',new))
