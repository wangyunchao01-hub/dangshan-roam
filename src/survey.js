import {review as roadReview} from './road-review.js'
import {walkSites,loop,enterTrail} from './shore.js'
import {nearest} from './routes.js'
import {goldView} from './venues.js'
import survey from './survey.json'
import city from './data.json'
import district from './district.json'
import lanes from './lanes.json'
import park from './civic-space.js'
import compounds from './compounds.json'
import {inside} from './inside.js'
const {hypot,min,max,cos,sin,round,atan2,PI}=Math
const zw=survey.ziwei
const fits={...survey.estates,...zw.blocks}
const roads=[...city.roads,...district.roads,...lanes.roads]
const blocks=[...city.bld.map(b=>[b[1],b[2],b[5]]),...district.bld].map(([p,f,style],i)=>{
 const [id,label,state]=survey.info[i]
 const x=p.reduce((s,t)=>s+t[0],0)/p.length,z=p.reduce((s,t)=>s+t[1],0)/p.length
 const area=Math.abs(p.reduce((s,[u,v],j)=>s+u*p[(j+1)%p.length][1]-v*p[(j+1)%p.length][0],0))*.5
 return {id,label,state,p,f,style,x,z,area}
})
const ids=new Map(blocks.map(t=>[t.id,t]))
const label=t=>t.style==='gold'?'中国黄金 · C535':t.label?(/^\d+$/.test(t.label)?t.label+' 栋':t.label):t.id
export function fieldReview(s,{setFree,jump,orbit,walk,clearCamera}){
 const el=document.createElement('section')
 el.id='study';el.hidden=true
 el.innerHTML=`<div class="studyTop"><strong>砀山　/　实景校准</strong><button id="focusZiwei">紫薇公馆</button><button id="focusSouth">在水一方·南</button><button id="focusNorth">北区</button><button id="focusGold">中国黄金</button><button id="focusSite">帝景水岸</button><button id="studyAll">全城</button><button id="reviewBack">返回漫游 ×</button></div>
 <div class="studyBody"><div id="plan"><canvas aria-label="北向正投影校准图"></canvas><div id="ruler"></div><div id="magnify"><button>＋</button><button>－</button></div></div>
 <aside><div id="streetReview">
 <select id="trialRoad" aria-label="本轮试车路线"></select>
 <select id="streetZone" aria-label="选择复核片区"></select>
 <select id="streetCase" aria-label="按原待核号定位"></select>
 <select id="footLink" aria-label="定位步行接驳"></select>
 <select id="priority" aria-label="查看复位与待核楼体"></select>
 <div id="streetInfo" aria-live="polite"></div></div>
 <div class="note">北向正投影　·　点楼查看尺寸</div><div id="picked"></div>
 <div class="controls"><button id="go3">近看楼体</button><button id="replay">原图机位</button><button id="driveSite">北侧驾车</button><button id="walkSite">西门步行</button></div>
 <form><input id="addr" aria-label="模型编号或样区楼号" placeholder="模型编号或楼号，如 67"><button>定位</button></form>
 <div class="filters"><label><input type="checkbox" id="numbers" checked>楼号</label><label><input type="checkbox" id="axes" checked>道路中线</label><label><input type="checkbox" id="changes">旧版对照</label><label><input type="checkbox" id="pending" checked>待核路段</label></div>
 <div id="report"></div><p class="note">绿虚线为推定步行路线，青色实线为通行中线，红虚线为复核后未作独立车道的原线。从列表选择片区后，亮红线标出所选断点，橙框为旧楼廓，棕色虚线为改线前的中线，橙色虚线为上轮待核路段。紫点为推定单元口。退出片区后，橙线显示样区历史楼廓，橙色块为样区旧版绿地或铺装占路。金点为地图门标，蓝点为道路接入。</p>
 <details><summary>叠加本地参考图</summary><input type="file" accept="image/*" id="refFile"><label>透明度<input id="opacity" type="range" value="42"></label><label>旋转<input id="angle" type="range" min="-180" max="180" value="0" step=".1"></label><label><input type="checkbox" id="adjust">拖动和缩放参考图</label><p class="note">载入后先对齐两个路口，再取消勾选以锁定位置。图片仅留在当前页面。</p><button id="clearRef">移除图像</button></details></aside></div>`
 document.body.append(el)
 const $=sel=>el.querySelector(sel),c=$('canvas'),g=c.getContext('2d')
 let x=780,z=-804,k=1,w,h,selection=ids.get('D47'),ref=null,drag=null,initialized=false
 const review=survey.streets,zoneList=$('#streetZone'),caseList=$('#streetCase')
 const trials=$('#trialRoad')
 const trial=()=>review.edits.find(e=>String(e.id)===trials.value)
 const title={38:'西口到东口',40:'南口到西支',41:'楼东窄弯',53:'球场西侧'}
 trials.add(new Option('本轮试车 · 道北路沿线',''))
 for(const edit of review.edits)trials.add(new Option(edit.name+' · '+title[edit.id],edit.id))
 trials.onchange=()=>{
  const edit=trial()
  if(edit)locate(edit.name,-1,null,edit)
  else locate(zoneList.value)
 }
 const priority=$('#priority'),footList=$('#footLink')
 footList.add(new Option('步行接驳与环线',''))
 footList.add(new Option('嘉泰广场 · 两桥步行环线',walkSites.length))
 park.connections.forEach(([name,label],i)=>footList.add(new Option(name+' · '+label,i+1)))
 const activeLink=()=>walkSites[Number(footList.value)-1]
 footList.onchange=()=>{
  const link=activeLink()
  if(!link){locate(zoneList.value);return}
  const pts=link[3]
  locate(link[0],-1,pts)
 }
 priority.add(new Option('楼位复核 · 复位与待核',''))
 for(const id of Object.keys(review.priority).sort((i,j)=>Number(review.changes[j].latest)-Number(review.changes[i].latest)||Number(review.changes[j].restored)-Number(review.changes[i].restored)||review.changes[j].shift-review.changes[i].shift)){
  priority.add(new Option(id+' · '+(review.changes[id].restored?(review.changes[id].latest?'本轮复位 ':'此前复位 ')+review.changes[id].shift+' m':'待核 · '+review.changes[id].shift+' m'),id))
 }
 priority.onchange=()=>{
  if(!priority.value){$('#studyAll').click();return}
  const t=ids.get(priority.value)
  x=t.x;z=t.z;k=min(w,h)/max(95,Math.sqrt(t.area)*4)
  $('#changes').checked=true
  $('#addr').value='';$('#addr').setCustomValidity('')
  pick(t);$('aside').scrollTop=0
 }
 let area=null,issue=-1
 const localReview=()=>!!area||!!priority.value
 zoneList.add(new Option('全城复核 · '+review.zones.length+' 个片区',''))
 for(const r of review.zones)zoneList.add(new Option(r.name+' · '+(r.todo.length?'复核 '+r.todo.length+' 段':'已通'),r.name))
 caseList.add(new Option('查看道路复核 · 全城 '+survey.excluded.length+' 段',''))
 survey.excluded.forEach(([name,len],i)=>caseList.add(new Option('#'+(i+1)+' '+name+' · '+len+' m',i+1)))
 function locate(name,n=-1,link=null,edit=null){
  if(!edit)trials.value=''
  if(!link)footList.value=''
  if(!name){$('#studyAll').click();return}
  area=review.zones.find(a=>a.name===name)
  issue=n;zoneList.value=name;caseList.value=n<0?'':String(n+1)
  let [u,v,a,b]=area.bounds
  if(n>=0){
   const pts=survey.excluded[n][2],xx=pts.map(q=>q[0]),zz=pts.map(q=>q[1])
   u=min(...xx);v=min(...zz);a=max(...xx);b=max(...zz)
   $('#pending').checked=true
  }
  if(edit)link=edit.pts.concat(review.oldAxes[review.edits.indexOf(edit)])
  if(link){
   const xx=link.map(q=>q[0]),zz=link.map(q=>q[1])
   x=(min(...xx)+max(...xx))/2;z=(min(...zz)+max(...zz))/2
   k=min(w/max(76,max(...xx)-min(...xx)+42),h/max(76,max(...zz)-min(...zz)+42))
  }else{x=(u+a)/2;z=(v+b)/2;k=min(w/(a-u+100),h/(b-v+100))}
  const dist=t=>hypot(t.x-x,t.z-z)
  const closest=blocks.reduce((best,t)=>dist(t)<dist(best)?t:best)
  $('#addr').value='';$('#addr').setCustomValidity('')
  pick(closest,true)
  $('aside').scrollTop=0
 }
 zoneList.onchange=()=>locate(zoneList.value)
 caseList.onchange=()=>caseList.value?locate(survey.excluded[caseList.value-1][0],caseList.value-1):locate(zoneList.value)
 const uv=([u,v])=>[w/2+(u-x)*k,h/2+(v-z)*k]
 const at=(u,v)=>[x+(u-w/2)/k,z+(v-h/2)/k]
 const path=pts=>pts.forEach((q,i)=>i?g.lineTo(...uv(q)):g.moveTo(...uv(q)))
 function fill(rings,col,edge=null){
  g.beginPath();for(const r of rings){path(r);g.closePath()}g.fillStyle=col;g.fill('evenodd')
  if(edge){g.strokeStyle=edge;g.lineWidth=1.3;g.stroke()}
 }
 function stroke(p,col,size){g.beginPath();path(p);g.strokeStyle=col;g.lineWidth=size;g.stroke()}
 function draw(){
  if(el.hidden)return
  g.fillStyle='#e2e5dd';g.fillRect(0,0,w,h)
  fill([city.river,city.island],'#87b5c5')
  for(const group of [park.paved,park.courts,park.plazas])for(const r of group)fill(r,'#d6cfc2')
  for(const group of [park.yards,park.lawn])for(const r of group)fill(r,'#bed2b3')
  for(const p of district.creek)fill([p],'#87b5c5')
  if(localReview()){
   for(const [kind,p,width] of park.paths)stroke(p,kind===3?'#9e704c':'#faf3df',max(1,width*k))
  }
  for(const r of lanes.sidewalk)fill(r,'#fcf9ec')
  for(const r of lanes.asphalt)fill(r,'#75878d')
  fill([[[396,208],[425,208],[425,262],[396,262]]],'#b0d5ad')
  fill([[[402.5,220],[418.5,220],[418.5,250],[402.5,250]]],'#cb9279','#fff')
  for(const [u,v] of lanes.courts){
   const rect=(a,b)=>[[u-a,v-b],[u+a,v-b],[u+a,v+b],[u-a,v+b]]
   fill([rect(29.5,14.5)],'#639881')
   fill([rect(26.5,13)],'#639881','#fffae6')
   stroke([[u,v-13],[u,v+13]],'#fffae6',1)
   g.beginPath();g.arc(...uv([u,v]),4.7*k,0,2*PI);g.stroke()
   for(const t of [-1,1])stroke([[u+t*26.5,v-7],[u+t*18.5,v-7],[u+t*18.5,v+7],[u+t*26.5,v+7]],'#fffae6',1)
  }
  if(ref){
   g.save();g.translate(...uv([ref.x,ref.z]));g.rotate(+$('[id=angle]').value*PI/180);g.globalAlpha=+$('#opacity').value/100
   const a=ref.size*k,b=a*ref.img.height/ref.img.width;g.drawImage(ref.img,-a/2,-b/2,a,b);g.restore()
  }
  if($('#axes').checked)for(const r of roads)stroke(r.p,'#65fff2',k<.6?.6:1.25)
  const visible=[]
  for(const t of blocks){
   const [u,v]=uv([t.x,t.z]);if(u< -180*k||v< -180*k||u>w+180*k||v>h+180*k)continue
   visible.push(t)
   fill([t.p],t===selection?'#085952':t.label||fits[t.id]?'#3a7776':t.state==='整栋平移'?'#8c7c73':'#637276',t===selection?'#f2cd68':null)
  }
  if(k>.85)for(const t of visible)for(const pt of (survey.features[t.id]||fits[t.id])?.doors||[]){
   const [u,v]=uv(pt);g.fillStyle='#7944ab';g.beginPath();g.arc(u,v,k>3?3.6:2.65,0,2*PI);g.fill();g.strokeStyle='#fff';g.lineWidth=1;g.stroke()
  }
  if(k>2){
   const corner=ids.get('C535'),[a,b,c,d]=corner.p
   const center=[(b[0]+c[0])/2,(b[1]+c[1])/2]
   stroke([a,b,c,d],'#f9bf55',3)
   const tip=[center[0]+5,center[1]-5]
   stroke([center,tip,[tip[0]-1.5,tip[1]],tip,[tip[0],tip[1]+1.5]],'#9a511f',2.7)
  }
  if($('#changes').checked){
   if(localReview()){
    const pos=review.priority[selection.id]
    if(pos?.p.length)fill([pos.p],'#794fcf42','#6535bb')
    for(const [id,b] of Object.entries(review.changes))if(b.latest||(!trial()&&id===selection.id))fill([b.old],'#ff902122','#c75a21')
    g.setLineDash([6,5])
    const priorAxes=!area&&pos?.p.length&&review.changes[selection.id].restored?
      (review.changes[selection.id].phase7?review.phase7Axes:review.previousAxes):review.oldAxes
    if(area)for(const p of review.oldPaths)stroke(p,'#87778b',1.6)
    for(const p of priorAxes)stroke(p,'#b9550e',2)
    for(const [,,p] of review.prior)stroke(p,'#f9931f',3)
    g.setLineDash([])
   }else{
   for(const rings of survey.old)fill(rings,'#ff8f24cf')
   for(const [id,p]of survey.cases)if(!fits[id])fill([p],'#ff902122','#db721d')
   for(const b of Object.values(survey.history.blocks))fill([b[1]],'#ff902122','#c75a21')
   for(const [id,b] of Object.entries(zw.history.blocks))if(zw.blocks[id].shift)fill([b[0]],'#ff902122','#c75a21')
   g.setLineDash([6,4]);for(const [,,p]of [...survey.history.missing,...zw.history.missing])stroke(p,'#ffab44',3);g.setLineDash([])
  }
  }
  if($('#pending').checked){
   g.setLineDash([5,4]);for(const [,l,p]of survey.excluded)stroke(p,'#b43d36',2.4);g.setLineDash([])
   for(const [,u,v]of survey.pending)fill([[[u-3,v],[u,v-3],[u+3,v],[u,v+3]]],'#bc413a')
  }
  if(area&&$('#pending').checked)for(const i of area.todo){
   const pts=survey.excluded[i][2],active=issue===i
   if(active){stroke(pts,'#fff9ec',9);stroke(pts,'#e42b35',5)}
   const [a,b]=uv(activeLink()&&hypot(pts[0][0]-activeLink()[3][0][0],pts[0][1]-activeLink()[3][0][1])<1?pts.at(-1):pts[0])
   g.fillStyle=active?'#a11927':'#8a3e3a';g.fillRect(a-15,b-9,30,18)
   g.fillStyle='#fff';g.textBaseline='middle';g.textAlign='center';g.font='bold 12px sans-serif';g.fillText('#'+(i+1),a,b)
  }
  if(area){
   const edit=trial()
   if(edit){
    const p=edit.pts
    g.save();g.lineJoin='round';g.lineCap='round'
    stroke(p,'#093c45',5);stroke(p,'#6affec',2.7)
    for(const [i,tag] of [[0,'起点'],[-1,'终点']]){
     const [a,b]=uv(p.at(i)),dy=p.at(i)[1]>z?10:-30
     g.fillStyle='#073e45';g.fillRect(a-20,b+dy,40,20)
     g.font='bold 12px sans-serif';g.textAlign='center';g.textBaseline='middle'
     g.fillStyle='#fffbea';g.fillText(tag,a,b+dy+10)
    }
    g.restore()
   }
   for(const link of walkSites){
    if(link===loop&&activeLink()!==loop)continue
    if(area.name!==link[0])continue
    const pts=link[3],focus=link===activeLink()
    stroke(pts,'#fffef4',focus?6:4)
    g.setLineDash([5,3]);stroke(pts,'#00754c',focus?3.5:2.5);g.setLineDash([])
    for(const end of [pts[0],pts.at(-1)]){
     g.beginPath();g.arc(...uv(end),focus?5:3,0,PI*2);g.fillStyle='#00754c';g.fill()
     g.lineWidth=1.5;g.strokeStyle='#fffeeb';g.stroke()
    }
   }
  }
  for(const [j,[u,v]]of compounds.gates.entries()){
   g.beginPath();g.arc(...uv([u,v]),k<.6?2:5,0,2*PI);g.fillStyle=compounds.marked[j]?'#ffca48':'#92d3ff';g.fill();g.strokeStyle='#234';g.lineWidth=1;g.stroke()
  }
  g.font='bold 12px sans-serif';g.textAlign='center';g.textBaseline='middle'
  for(const t of visible)if($('#numbers').checked&&(t===selection||t.label&&k>.83||fits[t.id]&&k>1.65&&fits[t.id].width*k>37||k>3&&t.area>155)){
   const [u,v]=uv([t.x,t.z]),n=label(t)
   g.lineWidth=3;g.strokeStyle='#193e46';g.strokeText(n,u,v);g.fillStyle='white';g.fillText(n,u,v)
  }
  if(activeLink()===loop){
   const [a,b]=uv(loop[3][0])
   g.fillStyle='#005639';g.fillRect(a-20,b-28,40,18)
   g.fillStyle='white';g.fillText('起点',a,b-19)
  }
  const dist=[1,2,5,10,20,50,100,200,500,1000].find(d=>d*k>62)||1000
  $('#ruler').style.width=dist*k+'px';$('#ruler').textContent='↑ 北　'+dist+' m'
 }
 function pick(t,retain=false){
  if(!retain){footList.value=trials.value='';area=null;issue=-1;zoneList.value=caseList.value=''}
  $('aside').classList.toggle('walkingSite',!!activeLink())
  $('aside').classList.toggle('trialSite',!!trial())
  $('#streetInfo').textContent=''
  selection=t
  priority.value=area?'':review.priority[t.id]?t.id:''
  const feature=survey.features[t.id],v=survey.vol[t.id],slope=t.style==='gold'||t.style==='hao'||t.style==='market'||t.style==='school'||t.style==='hanting'||t.style==='juran'||t.style==='pavilion'||t.style==='old'
  const H=t.f*3.08+1.1,fit=fits[t.id]
  const local=!!zw.blocks[t.id]
  $('#focusZiwei').classList.toggle('active',local)
  $('#replay').textContent=fit?'全区俯瞰':'原图机位'
  $('#driveSite').textContent=fit?(fit.zone==='北区'?'南侧驶入':'北侧驶入'):'北侧驾车'
  $('#walkSite').textContent=local?'南岸步行':fit?(fit.zone==='北区'?'楼间步行':'球场步行'):'西门步行'
  $('#report').textContent=(local?'紫薇公馆片区 · 3 处过河位置待核。楼号为模型编号，楼层沿用旧版。蓝点和紫点分别表示接路位置和推定单元口。':fit?'在水一方 · 补通 18 段约 1.30 km。蓝点仅为道路接入，紫点为推定单元口。楼层沿用旧版，模型编号并非楼号。':'帝景水岸 · 绿地等占路 '+round(survey.before[3])+' → '+round(survey.after[3])+' ㎡')+'　全城待核 '+survey.excluded.length+' 段'
  for(const key of ['South','North'])$('#focus'+key).classList.toggle('active',fit?.zone===(key==='North'?'北区':'南区'))
  $('#picked').innerHTML='<h2>'+(local?'紫薇公馆 · ':fit?'在水一方'+fit.zone+' · ':'')+label(t)+(t.label?' · '+t.id:'')+'</h2><div>'+t.state+'　'+(slope?'特制模型':'约 '+t.f+' 层')+'</div>'+
   (t.style==='gold'?'<p>主门朝东北 45° · 斜面宽约 '+hypot(t.p[2][0]-t.p[1][0],t.p[2][1]-t.p[1][1]).toFixed(1)+' m<br>两翼各约 6.4 m · 酒店上部退后</p>':'')+
   (v?'<p>长 '+v[0].toFixed(1)+' × 宽 '+v[1].toFixed(1)+' m<br>朝东顺时针 '+v[2].toFixed(1)+'°　样本 '+v[4]+' 个<br>遥感高度中位数 '+v[6].toFixed(1)+' m</p>':'')+
   (fit?'<p>'+fit.width+' × '+fit.depth+' m　中心移动 '+fit.shift+' m<br><small>'+fit.source+' · 高度样本 '+fit.count+' 个'+(fit.count?'，中位 '+fit.median+' m':'')+'<br>'+fit.check+' · 预留外挑后余 '+fit.reserve+' m</small></p>':'')+
   (feature?'<small>含外挑净距 '+feature.gap.toFixed(2)+' m · 阳台 '+feature.balconies+' 列<br>推定雨篷 '+feature.doors.length+' 处，紫点为推定位置</small>':'')+
   '<p>占地 '+round(t.area)+' ㎡'+(slope?'':'　主体高 '+H.toFixed(1)+' m<br>主体约 '+round(H*t.area).toLocaleString()+' m³')+'</p><small>距车道 '+survey.gap[t.id].toFixed(2)+' m<br>模型估算 · '+(t.x<0?'西':'东')+Math.abs(round(t.x))+' / '+(t.z<0?'北':'南')+Math.abs(round(t.z))+' m</small>'
  const sample=review.heights[t.id]
  if(sample&&!fit&&!v){
   const [count,median,check]=sample
   $('#picked').insertAdjacentHTML('beforeend','<div class="note">2020 年栅格 · '+count+' 个样本'+(count?' · 中位高 '+median+' m':'')+'<br>'+check+' · 每层约 '+round(t.area*3.08).toLocaleString()+' m³</div>')
  }
  const change=review.changes[t.id]
  if(change)$('#picked').insertAdjacentHTML('beforeend','<div class="shift">'+change.source+(change.restored?(change.latest?' · 本轮复位 ':' · 此前复位 '):' · 历史移动 ')+change.shift+' m'+(!change.restored&&change.shift>=10?' · 优先核位置':'')+'</div>')
  if(localReview()){
   $('#focusZiwei').classList.remove('active')
   for(const key of ['South','North'])$('#focus'+key).classList.remove('active')
   $('#replay').textContent='俯瞰此处'
   $('#driveSite').textContent='就近试车'
   $('#walkSite').textContent='就近步行'
   if(!area){
    const pos=review.priority[t.id]
    $('#streetInfo').textContent=pos.note+(pos.p.length?'。与同一参考轮廓交并比 '+pos.prev+'% → '+pos.now+'%':'')
    $('#report').textContent='旧版对照中，橙框为调整前的楼体，棕色虚线为复位前道路中线，紫色为公开轮廓。交并比衡量平面重叠程度，无法确认实际门位或层数。'
   }else{
   const msg=area.todo.length?'已复核原线 '+area.todo.map(i=>'#'+(i+1)).join('、'):'原待核路段均已接通'
   const [why,near]=review.details[issue]||[]
   $('#streetInfo').textContent=issue<0?(area.offset?'本轮推定改线 · '+msg:msg):'第 '+(issue+1)+' 段 · '+why+(near.length?'，邻近 '+near.join('、'):'')+'。'+roadReview[issue][1]+'。'
   const link=activeLink(),edit=trial()
   if(edit){
    $('#streetInfo').textContent=edit.note+'。最窄处估宽 '+edit.width+' 米。'
    $('#driveSite').textContent='从起点试车'
    $('#report').textContent='与上轮描线最大偏差约 '+edit.offset+' 米。勾选「旧版对照」可查看原线。通行仅在模型内验证，实际走向和门位待核。'
   }else if(link){
    const [,label,width,pts]=link
    const len=pts.slice(1).reduce((d,[u,v],i)=>d+hypot(u-pts[i][0],v-pts[i][1]),0)
    $('#streetInfo').textContent=area.name+' · '+label+'，步行约 '+len.toFixed(1)+' 米。绿虚线为推定步行路线。'
    $('#walkSite').textContent='从起点步行'
    $('#report').textContent=link===loop?'从南侧栈桥出发，沿岛上步道向北，经北桥回到岸边。全程步行，车辆留在南巷。':'步道估宽 '+width+' 米，不参与车辆导航。红虚线表示车辆通行仍待核。'
   }else if(issue>=0){
    $('#report').textContent=area.name+' · '+roadReview[issue][2]+'。影像仅供推绘，实地通行条件未核实。'
    if([2,10,13,25,27].includes(issue))$('#walkSite').textContent='从步道起点出发'
   }else $('#report').textContent=area.name+' · 原线 '+area.last+' → '+area.todo.length+' 段，支路净增 '+area.delta+' m。'+(area.offset?'推定改线，最大偏差约 '+area.offset+' m。':'')+'试车从图心附近的车道出发。'
   }
  }
  draw()
 }
 function resize(){
  if(el.hidden)return
  w=c.clientWidth;h=c.clientHeight;const r=min(2,window.devicePixelRatio)
  c.width=w*r;c.height=h*r;g.setTransform(r,0,0,r,0,0)
  if(!initialized){k=min(w,h)/375;initialized=true}draw()
 }
 const goldFocus=()=>{x=-18;z=17;k=min(w,h)/64;$('#addr').value='';$('#addr').setCustomValidity('');pick(ids.get('C535'))}
 $('#focusGold').onclick=goldFocus
 const focus=()=>{$('#addr').value='';$('#addr').setCustomValidity('');x=773;z=-802;k=min(w,h)/375;pick(ids.get('D47'))}
 const close=()=>{el.hidden=true;s.pause=false;clearCamera();s.pressed.clear();document.activeElement?.blur()}
 const zone=north=>{
  x=north?245:404;z=north?-54:162;k=north?min(w/168,h/150):min(w/220,h/353)
  $('#addr').value='';$('#addr').setCustomValidity('')
  pick(ids.get(north?'C91':'C55'))
 }
 $('#focusSouth').onclick=()=>zone(false)
 $('#focusNorth').onclick=()=>zone(true)
 const ziweiFocus=()=>{
  x=-327;z=-804;k=min(w/638,h/378)
  $('#addr').value='';$('#addr').setCustomValidity('');pick(ids.get('D1448'))
 }
 $('#focusZiwei').onclick=ziweiFocus
 const here=()=>s.free?s.orbit:s
 const inNorth=()=>here().x>180&&here().x<310&&here().z< -7&&here().z> -110
 const inSouth=()=>here().x>310&&here().x<491&&here().z>16&&here().z<310
 function open(){clearCamera();s.speed=0;s.cruise=null;s.pause=true;s.pressed.clear();el.hidden=false;resize();if(area&&hypot(here().x-x,here().z-z)<120)pick(selection,true);else if(here().x> -640&&here().x< -42&&here().z> -965&&here().z< -636)ziweiFocus();else if(inNorth()||inSouth())zone(inNorth());else if(s.free&&hypot(s.orbit.x+17.1,s.orbit.z-20.05)<4)goldFocus();else if(s.free&&s.orbit.x>590&&s.orbit.z< -660)focus();else pick(selection)}
 function view(action){close();setFree(true);document.getElementById('freeTip').classList.add('gone');action()}
 function ziwei(){
  const ratio=innerHeight/innerWidth
  view(()=>ratio>1.25?orbit.focus(-310,-800,-.1,max(595,ratio*340),1.16,8):
   orbit.focus(-326,-798,-1.46,max(435,ratio*615),1.12,8))
 }
 function water(north=false){
  view(()=>{
   const ratio=innerHeight/innerWidth
   if(north)orbit.focus(245,-52,-1.37,max(167,ratio*163),1.1,5)
   else orbit.focus(404,179,-1.38,max(370,ratio*235),1.16,8)
  })
 }
 function replay(){
  view(()=>{const yaw=.008298,tilt=.778684,dist=130.4041/sin(tilt)
   Object.assign(s.orbit,{x:613.44+dist*cos(tilt)*cos(yaw),z:-800.769+dist*cos(tilt)*sin(yaw),height:0,distance:dist,yaw,tilt})
  })
 }
 function drive(walkMode){
  close();setFree(false)
  if(localReview()){
   if(!walkMode&&trial()){
    const [[a,b],[u,v]]=trial().pts
    const f=min(.5,6/hypot(u-a,v-b))
    jump(a+(u-a)*f,b+(v-b)*f,atan2(v-b,u-a))
    return
   }
   if(walkMode&&activeLink()){enterTrail(s,activeLink(),jump,walk);return}
   if(walkMode){
    const index=({2:4,10:7,13:8,25:5})[issue]
    if(index!==undefined){enterTrail(s,walkSites[index],jump,walk);return}
    if(issue===27){
     const [[a,b],[u,v]]=survey.excluded[issue][2],pt=nearest(a,b)
     jump(pt.x,pt.z,pt.a);walk()
     Object.assign(s,{x:a,z:b,a:atan2(v-b,u-a),cam:atan2(v-b,u-a)})
     return
    }
   }
   const pt=nearest(x,z)
   jump(pt.x,pt.z,pt.a)
   if(walkMode)walk()
   return
  }
  if(zw.blocks[selection.id]){
   if(walkMode){jump(-462,-732.14,-.45);walk()}
   else jump(-252.976,-932.343,1.81)
   return
  }
  const fit=survey.estates[selection.id]
  if(fit){
   if(fit.zone==='北区')jump(...(walkMode?[245,-28,-1.62]:[245.3,-14,-1.609]))
   else jump(...(walkMode?[414,270,-1.71]:[399,24,1.57]))
   if(walkMode)walk()
   return
  }
  if(walkMode){jump(593,-849,.26);walk()}else jump(763.78,-907,1.5946)
 }
 $('#reviewBack').onclick=close;$('#focusSite').onclick=focus;$('#studyAll').onclick=()=>{x=-150;z=-140;k=min(w/2750,h/2240);pick(ids.get('D47'));$('#report').textContent='全城 · '+review.zones.length+' 个片区，待核 '+survey.excluded.length+' 段。请选择片区或待核号。'}
 $('#go3').onclick=()=>view(()=>selection.style==='gold'?goldView(orbit):orbit.focus(selection.x,selection.z,-1.34,.5*min(280,max(148,Math.sqrt(selection.area)*5)),.7,selection.f*1.6))
 $('#replay').onclick=()=>localReview()?view(()=>orbit.focus(x,z,-1.53,max(115,h/k*1.17,w/k*innerHeight/innerWidth),1.14,6)):zw.blocks[selection.id]?ziwei():survey.estates[selection.id]?water(survey.estates[selection.id].zone==='北区'):replay();$('#driveSite').onclick=()=>drive(false);$('#walkSite').onclick=()=>drive(true)
 $('form').onsubmit=e=>{e.preventDefault();const n=$('#addr').value.trim().replace(/栋$/,'').replace(/^中国黄金$/,'C535').toUpperCase(),t=ids.get(n)||blocks.find(t=>n&&t.label===n)
  if(t){footList.value=trials.value='';x=t.x;z=t.z;k=min(w,h)/155;pick(t,!!area&&area.bounds[0]-50<x&&x<area.bounds[2]+50&&area.bounds[1]-50<z&&z<area.bounds[3]+50);$('#addr').blur()}else{$('#addr').setCustomValidity('请输入模型编号或样区楼号');$('#addr').reportValidity()}}
 $('#addr').oninput=e=>e.target.setCustomValidity('')
 for(const input of el.querySelectorAll('input[type=checkbox],input[type=range]'))input.oninput=draw
 $('#refFile').onchange=e=>{const file=e.target.files[0];if(!file)return;const img=new Image(),url=URL.createObjectURL(file)
  img.onload=()=>{URL.revokeObjectURL(url);ref={img,x,z,size:w/k};$('#adjust').checked=true;draw()};img.onerror=()=>URL.revokeObjectURL(url);img.src=url}
 $('#clearRef').onclick=()=>{ref=null;$('#refFile').value='';$('#adjust').checked=false;draw()}
 const adjusting=()=>ref&&$('#adjust').checked
 function zoom(f,u=w/2,v=h/2){
  const [a,b]=at(u,v)
  if(adjusting()){ref.size*=f;ref.x=a+(ref.x-a)*f;ref.z=b+(ref.z-b)*f}
  else{k=max(.07,min(17,k*f));x=a-(u-w/2)/k;z=b-(v-h/2)/k}
  draw()
 }
 $('#magnify').firstElementChild.onclick=()=>zoom(1.4);$('#magnify').lastElementChild.onclick=()=>zoom(.714)
 c.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),e.offsetX,e.offsetY)}
 c.onpointerdown=e=>{drag=[e.offsetX,e.offsetY,0];c.setPointerCapture(e.pointerId)}
 c.onpointermove=e=>{if(!drag)return
  const u=e.offsetX,v=e.offsetY,dx=(u-drag[0])/k,dz=(v-drag[1])/k
  if(adjusting()){ref.x+=dx;ref.z+=dz}else{x-=dx;z-=dz}
  drag=[u,v,drag[2]+hypot(dx,dz)*k];draw()}
 c.onpointerup=e=>{if(drag&&drag[2]<5&&!adjusting()){
  const where=at(e.offsetX,e.offsetY),t=blocks.find(o=>inside(...where,o.p));if(t){footList.value=trials.value='';pick(t,!!area)}}drag=null}
 c.onpointercancel=()=>drag=null
 addEventListener('resize',resize)
 addEventListener('keydown',e=>{
  if(!el.hidden){if(e.code==='Escape'||(e.code==='KeyK'&&e.target.tagName!=='INPUT'))close();e.stopImmediatePropagation()}
  else if(e.code==='KeyK'&&!e.repeat&&!s.pause&&!e.metaKey&&!e.ctrlKey){open();e.stopImmediatePropagation()}
 },true)
 document.getElementById('surveyBtn').onclick=open
 document.getElementById('siteBtn').onclick=replay
 document.getElementById('waterBtn').onclick=()=>water(inSouth())
 document.getElementById('ziweiBtn').onclick=ziwei
 return {open,replay,water,ziwei}
}
