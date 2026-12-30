// Continuous circuits in scene metres. No discontinuity or hidden respawn at
// a road end. The school streets have local circuits.
import {baseRoads} from './region.js'
import {schools} from './satellites.js'
import {bins} from './city-index.js'
import {touch} from './jt-traffic.js'
const {sin,cos,atan2,min,max,hypot,abs,sqrt,PI,floor}=Math
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1])
const angle=(a,b)=>atan2(b[1]-a[1],b[0]-a[0])
const offset=([x,z],a,d,r=0)=>[x+d*cos(a)-r*sin(a),z+d*sin(a)+r*cos(a)]
const reverse=p=>p.slice().reverse()
const join=(...lines)=>lines.flat().filter((p,i,list)=>!i||dist(p,list[i-1])>.15)
const road=i=>baseRoads[i].p
const normalized=(a)=>atan2(sin(a),cos(a))

// Miter an offset lane then fillet each bend. On open arterials reserve
// two full turning pockets inside the paved width for the return journey.
function path(points,r,loop=true,turn=0){
 const p=points.slice()
 if(dist(p[0],p.at(-1))<.2)p.pop()
 function shifted(q,i,list){
  const a=angle(list.at(i-1),q),b=angle(q,list[(i+1)%list.length])
  const t=normalized(b-a)/2
  return offset(q,a+t,0,r/cos(t))
 }
 if(loop)return p.map(shifted)
 function arc(list){
  const b=list.at(-1),a=angle(list.at(-2),b)
  const c=offset(b,a,-turn-6)
  const out=[offset(c,a,-16,r)]
  for(let i=0;i<=12;i++)out.push(offset(c,a,turn*sin(PI*i/12),turn*cos(PI*i/12)))
  out.push(offset(c,a,-16,-r))
  return out
 }
 const mid=p.filter((q,i)=>i&&i<p.length-1&&dist(q,p[0])>turn+26&&dist(q,p.at(-1))>turn+26)
 const line=[p[0],...mid,p.at(-1)]
 return [...line.map(shifted).slice(1,-1),...arc(line),...reverse(line).map(shifted).slice(1,-1),...arc(reverse(line))]
}
function curve(p){
 const points=[]
 for(let i=0;i<p.length;i++){
  const v=p[i],u=p.at(i-1),w=p[(i+1)%p.length],a=angle(u,v),b=angle(v,w)
  const d=min(7.1,.46*dist(u,v),.46*dist(v,w))
  const x=offset(v,a,-d),y=offset(v,b,d)
  const n=Math.ceil(d*1.6)
  for(let k=0;k<=n;k++){
   const t=k/n,h=1-t
   points.push(v.map((c,j)=>x[j]*h*h+2*h*t*c+t*t*y[j]))
  }
 }
 const spans=[],samples=[]
 let len=0
 for(let i=0;i<points.length;i++){
  const v=points[i],w=points[(i+1)%points.length],d=dist(v,w)
  if(d<1e-4)continue
  spans.push({start:len,end:len+d,v,dx:(w[0]-v[0])/d,dz:(w[1]-v[1])/d})
  len+=d
 }
 const count=Math.ceil(len),step=len/count
 let j=0
 for(let i=0;i<count;i++){
  const m=i*step
  while(spans[j].end<m)j++
  const {v,dx,dz,start}=spans[j]
  samples.push({x:v[0]+dx*(m-start),z:v[1]+dz*(m-start),i})
 }
 for(const q of samples){
  const before=samples.at(q.i-1),after=samples[(q.i+1)%count]
  q.a=atan2(after.z-before.z,after.x-before.x)
 }
 for(const q of samples){
  let limit=16
  for(let d=0;d<=18;d+=3){
   const u=samples[(q.i+d+2)%count],v=samples.at((q.i+d-2)%count)
   limit=min(limit,sqrt(9.8/(.001+abs(normalized(u.a-v.a)))+5.8*d))
  }
  q.limit=limit
 }
 function pose(m,out={}){
  const h=m/step,i=floor(h)%count,f=h-floor(h),a=samples[i],b=samples[(i+1)%count]
  out.x=a.x+(b.x-a.x)*f;out.z=a.z+(b.z-a.z)*f
  out.a=a.a+normalized(b.a-a.a)*f;out.dx=cos(out.a);out.dz=sin(out.a)
  out.limit=a.limit
  return out
 }
 return {samples,len,step,pose}
}
export function circuits(){
 const tracks=[]
 function lane(name,p,speed,site){
  const t={...curve(p),name,speed,site}
  t.id=tracks.length;tracks.push(t)
 }
 function ring(name,p,r,speed){
  for(const q of [p,reverse(p)])lane(name,path(q,r),speed)
 }
 ring('环城河内岸',join(road(4),...[11,10,9,8,7,6,5].map(i=>reverse(road(i)))),2.24,6.3)
 ring('宴嬉路与内环路',join(road(32),reverse(road(54)),reverse(road(53)),reverse(road(33))),2.67,7.6)
 ring('梨都路与道北路',join(...[24,25,26,27].map(road)),2.7,9.2)
 lane('人民路',path(join(reverse(road(28)),road(0),road(1),road(29)),2.72,false,5.25),8.4)
 lane('芒砀路',path(join(reverse(road(30)),reverse(road(2)),road(3),road(31)),2.45,false,5.1),8.1)
 const [fresh,old]=schools
 const [n,s]=fresh.street.roads
 // The north carriageway goes west. Turn via the two connecting streets.
 lane('迈瑞大道',join(reverse(n.p.slice(2,5)),s.p.slice(1,5)),7.3,fresh)
 for(const r of old.street.roads.slice(0,2))lane('老砀中 · '+r.name,path(r.p,2.66,false,5.3),7.2,old)
 return tracks
}
// Reserve crossing movements by road, allowing parallel opposing lanes.
// Precompute intersecting swept paths once instead of comparing every
// vehicle to every other vehicle in the simulation.
function crossings(tracks){
 const cells=bins()
 function root(q){while(q.parent&&q.parent!==q){q.parent=q.parent.parent;q=q.parent}return q}
 function unite(a,b){
  a.parent??=a;b.parent??=b
  const p=root(a),q=root(b)
  if(p!==q)p.parent=q
 }
 for(const t of tracks)for(const q of t.samples){
  q.id=t.id
  for(const o of cells.at(q.x,q.z)){
   if(o.id===t.id)continue
   if((o.x-q.x)**2+(o.z-q.z)**2<3.32**2)unite(o,q)
  }
  cells.add(q,q.x-3.4,q.z-3.4,q.x+3.4,q.z+3.4)
 }
 for(const t of tracks){
  const a=t.samples
  for(const q of a)if(q.parent)for(let j=1;j<=14;j++){
   const next=a[(q.i+j)%a.length]
   if(next.parent)unite(next,q)
  }
 }
 const zones=new Map()
 for(const t of tracks){
  const a=t.samples
  for(const q of a)if(q.parent){
   const key=root(q)
   if(!zones.has(key))zones.set(key,{owners:new Set()})
   for(let i=-4;i<=4;i++)a[(q.i+i+a.length)%a.length].zone=zones.get(key)
  }
  for(const q of a){
   for(let i=0;i<40;i++){
    const u=a[(q.i+i)%a.length]
    if(!u.zone)continue
    q.next=u.zone;q.to=i*t.step;break
   }
  }
 }
 return [...zones.values()]
}
export function cityTraffic(){
 const tracks=circuits(),zones=crossings(tracks),cars=[]
 let active=false,nearby=[],clock=0
 for(const t of tracks){
  const n=Math.round(t.len/(t.site?77:t.speed>8.8?104:82)),row=[]
  for(let k=0;k<n;k++){
   const m=(k+.49+.18*sin(2*k+t.id*4.7))*t.len/n
   const q=t.samples[floor(m/t.step)]
   if(q.zone)continue
   const desired=t.speed*(1+.077*cos(k*.91+t.id))
   const v={t,m,desired,speed:min(q.limit,desired),...t.pose(m),index:cars.length}
   row.push(v);cars.push(v)
  }
  for(let i=0;i<row.length;i++)row[i].leader=row[(i+1)%row.length]
 }
 function inView(v){return active&&!v.overlap}
 function blocks(x,z,a,foot=false){
  return active&&nearby.some(v=>!v.overlap&&touch(v,x,z,a,foot))
 }
 const next={}
 function advance(s,dt){
  const cam=s.free?s.orbit:s
  const water=s.transport==='launch'||s.transport==='speedboat'
  active=!s.cruise||water
  if(!active)return
  clock+=dt;nearby=[]
  const driver=s.walk?s.park:s
  // Earliest arrival wins. A car holds its reservation until its tail
  // clears the conflict. Gaps behind stopped vehicles stay outside the box.
  for(const j of zones)j.candidate=null
  for(const v of cars){
   const q=v.t.samples[floor(v.m/v.t.step)]
   v.q=q
   if(v.held&&q.next!==v.held){v.held.owners.delete(v);v.held=null}
   const j=q.next
   const gap=(v.leader.m-v.m+v.t.len)%v.t.len
   v.room=gap-7.1
   if(!j||v.held||q.to>13||gap<q.to+19||v.speed<.05&&v.delayed)continue
   const corridor=v.t.id<6?floor(v.t.id/2):v.t.id
   if(j.owners.size){
    if(j.corridor===corridor&&clock-j.since<4.6){j.owners.add(v);v.held=j}
    continue
   }
   const eta=q.to/max(3,v.speed)
   if(!j.candidate||eta<j.eta){j.eta=eta;j.candidate=v;j.corridor=corridor}
  }
  for(const j of zones)if(j.candidate){j.since=clock;j.owners.add(j.candidate);j.candidate.held=j}
  for(const v of cars){
   const {dx,dz,q,t}=v
   let room=v.room
   if(q.next&&!v.held)room=min(room,q.to-1.4)
   v.delayed=false
   function yieldTo(o,foot){
    const x=o.x-v.x,z=o.z-v.z,f=x*dx+z*dz
    if(f<=0||f>42||v.overlap)return
    const width=foot?1.64:2.18+1.6*abs(sin(o.a-v.a))
    if(abs(z*dx-x*dz)<width){
     const gap=f-(foot?4.35:8.65)
     room=min(room,gap);v.delayed=gap<1
    }
   }
   if(!water)yieldTo(driver,false)
   if(s.walk)yieldTo(s,true)
   const pace=t.speed+.42*(v.desired-t.speed)+max(-1.2,min(1.22,(v.room-71)*.052))
   const target=min(pace,v.limit,sqrt(6.8*max(0,room)),max(0,room*.95))
   const rate=max(-7.5*dt,min(2.15*dt,target-v.speed))
   v.speed=max(0,v.speed+rate);v.braking=rate<-.58*dt||v.speed<.6
   const m=(v.m+min(max(0,room),dt*v.speed))%t.len
   t.pose(m,next)
   const contact=o=>!water&&touch(o,driver.x,driver.z,driver.a,false)||s.walk&&touch(o,s.x,s.z,s.a,true)
   if(contact(next)&&!contact(v)){v.speed=0;v.braking=true}
   else{
    // The map and school portals can put the player directly on an NPC.
    v.overlap=!!contact(next)
    Object.assign(v,next);v.m=m
   }
   if(abs(cam.x-v.x)<22&&abs(cam.z-v.z)<22)nearby.push(v)
  }
 }
 return {cars,advance,blocks,inView,tracks,zones}
}
