import {wen} from './market-plan.js'
import {landscapes} from './landmark-plan.js'
import {openFootway} from './school-links.js'
// Walkable strips cut against the same fence, tree, bridge and parked-car
// tests as manual walking. A short isolated fragment never spawns a person.
import {baseRoads} from './region.js'
import {schools} from './satellites.js'
import {avenueWalks} from './newStreet.js'
import {oldWalks} from './oldHigh.js'
import {polygons} from './city-index.js'
import {move} from './geom.js'
import {blocked} from './physics.js'
import {surfaceRoad} from './routes.js'
import lanes from './lanes.json' with {type:'json'}
import old from './oldStreet.json' with {type:'json'}
import city from './data.json' with {type:'json'}
import district from './district.json' with {type:'json'}
const {hypot,cos,sin,atan2,abs}=Math

export function streetTrails(){
 const paths=[],walk=polygons(),walls=polygons()
 for(const p of [...openFootway(lanes.sidewalk[0]),...lanes.sidewalk.slice(1),...old.side])walk.add(p,true)
 for(const r of [...city.bld.map(b=>b[1]),city.mall,...district.bld.map(b=>b[0]),...schools.flatMap(s=>s.buildings.map(b=>b[0]))])walls.add([r],true)
 function sample(line,h,kind,offset=0,valid=()=>true){
  let points=[]
  const estate=kind==='小区'
  function save(){
   if(points.length>=37){
    const len=(points.length-1)*.5
    paths.push({points,len,y:h,park:true,street:kind,half:estate?1.28:kind==='街道'?1:1.2,kind:2})
   }
   points=[]
  }
  let rest=0
  for(let i=1;i<line.length;i++){
   const [x,z]=line[i-1],[u,v]=line[i],d=hypot(u-x,v-z)
   if(d<.01)continue
   const a=atan2(v-z,u-x),dx=cos(a),dz=sin(a)
   for(;rest<d;rest+=.5){
    const [X,Z]=move(x,z,a,rest,offset),last=points.at(-1)
    if(last&&(last.dx*dx+last.dz*dz<.91||hypot(last.x-X,last.z-Z)>.79))save()
    if(!valid(X,Z)||walls.at(X,Z)||blocked(X,Z,estate?1.01:.81)){save();continue}
    points.push({x:X,z:Z,dx,dz})
   }
   rest-=d
  }
  save()
 }
 // One walking line per pavement, rather than offsetting through trees at
 // every bend. Split it where the sidewalk actually ends.
 for(const road of [...baseRoads,...old.roads]){
  for(const side of [-1,1]){
   sample(road.p,.127,'街道',side*(road.w*.5+(old.roads.includes(road)?2.05:city.roads.includes(road)?2.12:2.32)),(x,z)=>walk.at(x,z))
  }
 }
 for(const road of lanes.roads){
  if(road.w<3.95)continue
  sample(road.p,.003,'小区',road.w*.5-.53,(x,z)=>surfaceRoad(x,z).road.kind==='estate')
 }
 for(const line of avenueWalks)sample(line,.12,'新校街道')
 for(const [p,q,h]of oldWalks)sample([p,q],h,'老砀中')
 const local=(x,z)=>move(3860,-1380,.066,x,z)
 for(const [a,b,c,d,h] of [
   [-15,9,15,9,.025],[-14,-8,14,-8,.007],
   [-29,-14,-29,-355,-.016],[29,-12,29,-351,-.016],
   [-148,-50,-32,-50,-.016],[32,-48,131,-48,-.016],
   [-142,-154,120,-154,-.016],[-136,-232,132,-232,-.016],
   [-29,-65,29,-65,-.016],[138,-29,138,-245,-.016]
 ])sample([local(a,b),local(c,d)],h,'新砀中')
 for(const [a,b,h] of [
   [[1422.8,202],[1426.8,146],.015],
   [[1528,-137],[1526,-96],.01],
   [[1308.2,-71.9],[1339,-70.1],.03]
 ])sample([a,b],h,'老砀中')
 for(const path of wen.walks)sample(path,.023,wen.name)
 for(const site of [...schools,...landscapes])for(const path of site.walks||[])sample(path,.023,site.name)
 return paths
}

// Bake only tangent changes and their sample counts. One run expands to
// evenly spaced half-metre points for the shared walking code.
export function bakeWalks(){
 return streetTrails().map(({street,y,half,points})=>{
  const spans=[]
  for(const p of points){
   const q=spans.at(-1)
   if(q&&abs(q[2]-p.dx)<1e-7&&abs(q[3]-p.dz)<1e-7)q[4]++
   else spans.push([p.x,p.z,p.dx,p.dz,1])
  }
  return [street,y,half,spans]
 })
}
