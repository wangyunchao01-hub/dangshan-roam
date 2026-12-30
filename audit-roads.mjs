import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {nearest,route,containsRoad} from './src/routes.js'
import {check,blocked,parkedCollisions} from './src/physics.js'
import {addParked} from './src/parked.js'
import {eachLine,move} from './src/geom.js'
import {inside} from './src/inside.js'
import survey from './src/survey.json' with {type:'json'}
import city from './src/data.json' with {type:'json'}
import district from './src/district.json' with {type:'json'}
parkedCollisions(addParked({add(){}}))
const polygon=[...city.bld.map(b=>b[1]),...district.bld.map(b=>b[0])].map(p=>{
 const xs=p.map(q=>q[0]),zs=p.map(q=>q[1])
 return [p,Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]
})
function interior(x,z){return polygon.some(([p,l,t,r,b])=>x>=l&&x<=r&&z>=t&&z<=b&&inside(x,z,p))}
const length=p=>p.slice(1).reduce((sum,[u,v],i)=>sum+Math.hypot(u-p[i][0],v-p[i][1]),0)
const measure=n=>Number(n.toFixed(2))
function audit([name,len,p],i){
 let car=0,foot=0,covered=0,total=0
 const obstacles=new Set()
 eachLine(p,(x,z,u,v,a,d)=>{
  const n=Math.ceil(d/.25)
  for(let j=0;j<=n;j++){
   const [X,Z]=move(x,z,a,d*j/n),obs=interior(X,Z)?'building':check(X,Z,a)
   if(obs){obstacles.add(obs);car++}
   if(obs==='building'||blocked(X,Z,.43))foot++
   if(containsRoad(X,Z))covered++
   total++
  }
 },false)
 const a=nearest(...p[0]),b=nearest(...p.at(-1)),path=route(...p[0],...p.at(-1))
 assert(path.length>0&&route(a.x,a.z,0,0).length&&route(b.x,b.z,0,0).length,name)
 const ratio=count=>measure(100*count/total)
 const row=[i+1,name,len,total,ratio(car),ratio(foot),ratio(covered),[...obstacles].join('/'),a.road.name,measure(a.d),b.road.name,measure(b.d),measure(length(path))]
 return row
}
const rows=survey.excluded.map(audit)
assert.equal(rows.length,30)
if(process.argv.includes('--probe'))for(const row of rows)console.log(row.join('|'))
else{
 const {review}=await import('./src/road-review.js')
 const fields=['原待核号','片区','原估绘长度m','采样点数','原线汽车碰撞或楼内%','原线步行受阻或楼内%','现路面覆盖%','模型障碍类型','起点投影道路','起点偏距m','终点投影道路','终点偏距m','两投影点之间导航长度m','影像判读','模型处理','参考影像链接']
 const quote=s=>'"'+String(s??'').replaceAll('"','""')+'"'
 const out=[fields,...rows.map((r,i)=>{
  const [name,note,decision,url]=review[i]
  assert(name===r[1]&&url.startsWith('https://services.arcgisonline.com/'))
  return [...r,note,decision,url]
 })].map(r=>r.map(quote).join(',')).join('\r\n')
 writeFileSync(process.argv[2]||'道路复核结论.csv','\ufeff'+out+'\r\n')
 console.log('复核完成',rows.length,rows.reduce((n,r)=>n+r[3],0))
}
