import {scenes} from './landmark-plan.js'
import {Vector3} from 'three'
import {schools} from './satellites.js'
import {schoolPath} from './citydrive.js'

// Screen labels track the actual ground, including when rotating and panning.
// Clicking a label moves only the camera. The car stays where it was parked.
export function worldOverview(s,camera,orbit){
 const root=document.getElementById('overviewRoute'),stroke=root.querySelector('path')
 const north=schoolPath('square').filter(([x,z])=>x>925)
 const points=[...schoolPath(true).reverse(),...schoolPath()],q=new Vector3()
 const labels=[['隅子口',[0,0],[0,0,-1.48,417,.84,0]],
  ['梨花广场',scenes[0][1].slice(0,2),scenes[0][1]],
  ...schools.map(site=>[site.name,site.center,site.overview]),
  ...[6,7].map(i=>[i===6?'文化街':scenes[i][0],scenes[i][1].slice(0,2),scenes[i][1],i])].map(([name,center,view,spot])=>{
   const el=document.createElement('button')
   el.textContent=name;el.className='glass';el.title='俯瞰'+name
   el.onclick=()=>{
    if(name==='梨花广场')return s.focusLandmark(0)
    if(spot!=null)return s.focusLandmark(spot)
    const [x,z,a,d,t,h]=view
    orbit.focus(x,z,a,d*Math.max(1,innerHeight/innerWidth),t,h,true)
   }
   root.append(el)
   const pin=document.createElementNS('http://www.w3.org/2000/svg','path')
   pin.setAttribute('stroke','#ffe4a5');pin.setAttribute('stroke-width','1.35')
   pin.setAttribute('fill','#ffcf69')
   stroke.parentNode.append(pin)
   return {el,center,pin}
  })
 const project=([x,z])=>{
  q.set(x,2,z).project(camera)
  return [(q.x+1)*innerWidth/2,(1-q.y)*innerHeight/2,q.z]
 }
 let last=''
 return ()=>{
  root.hidden=!s.free||s.orbit.distance<1020||camera.position.y<730
  if(root.hidden){last='';return}
  const key=[...camera.matrixWorld.elements,innerWidth,innerHeight].join(',')
  if(last===key)return
  last=key
  const path=points.map(project)
  const line=p=>p.every(([,,z])=>z<1)?'M'+p.map(([x,y])=>x.toFixed(1)+' '+y.toFixed(1)).join('L'):''
  stroke.setAttribute('d',line(path)+line(north.map(project)))
  // The two sites across the street from each other need independent
  // targets even at phone scale. Move the captions, never their map pins.
  const occupied=[]
  // Label coordinates refer to their bottom edge. The controls stay in
  // screen space, including when rotating a phone into landscape.
  const controls=Array.from(document.querySelectorAll('#street,#tools,#alumni,#jt-open,#switchRide,#runSchools,#runSecond,#exploreBar,#orbitTools,#miniwrap'),
   el=>el.getBoundingClientRect()).filter(b=>b.width&&b.height)
  for(const {el,center,pin}of labels){
   const [x,y,z]=project(center)
   el.hidden=z>1||x<10||x>innerWidth-10||y<16||y>innerHeight-10
   if(el.hidden){pin.setAttribute('d','');continue}
   const half=el.offsetWidth*.5+3,h=el.offsetHeight+5
   let best=Infinity,X=x,Y=y-14
   for(let row=-4;row<=4;row++)for(let col=-4;col<=4;col++){
    const u=Math.max(half+4,Math.min(innerWidth-half-4,x+col*half))
    const v=y-14+row*h
    if(v<h+6||v>innerHeight-43)continue
    const cost=Math.hypot(u-x,(v-y+14)*1.24)+(row>0?4:0)
    if(cost>=best||controls.some(b=>u+half>b.left&&u-half<b.right&&v>b.top-4&&v-h<b.bottom+4)||occupied.some(([a,b,c,d])=>Math.abs(a-u)<c+half&&Math.abs(b-v)<Math.max(d,h)-.1))continue
    best=cost;X=u;Y=v
   }
   occupied.push([X,Y,half,h])
   el.style.left=X+'px';el.style.top=(Y+14)+'px'
   pin.setAttribute('d','M'+X+' '+(Y-h*.5)+'L'+x+' '+y+'m-3 0a3 3 0 1 0 6 0a3 3 0 1 0 -6 0')
  }
 }
}
