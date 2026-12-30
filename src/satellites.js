import {urban} from './urban.js'
import {additional} from './additional.js'
import {secondSchools} from './second.js'
import {fences} from './school-links.js'
// Campus features use the same metre grid as the rest of the city.
import {newPlan,buildNew,newMaterials} from './newHigh.js'
import {oldPlan,buildOld,oldMaterials} from './oldHigh.js'
import {newStreet,buildNewStreet,newStreetMaterials} from './newStreet.js'
import {oldStreet,buildOldStreet,oldStreetMaterials} from './oldStreet.js'
import {box,poly,eachLine,move} from './geom.js'
const stations=[
 {key:'new',name:'新砀中',title:'砀山中学 · 新校区',address:'迈瑞大道',plan:newPlan,street:newStreet,
  center:[3915,-1561],scale:2.75,overview:[3907,-1552,-1.41,446,.89,4],
  materials:()=>({...newMaterials(),...newStreetMaterials()}),build:()=>{buildNewStreet();buildNew()}},
 {key:'old',name:'老砀中',title:'砀山中学 · 老校区',address:'人民东路 168 号',plan:oldPlan,street:oldStreet,
  center:[1399,39],scale:2.98,overview:[1396,24,-1.45,430,.86,4],
  materials:()=>({...oldMaterials(),...oldStreetMaterials()}),build:()=>{buildOldStreet();buildOld()},
  streetSpots:[
   {name:'东苑书店',view:[1192.9,158.4,-1.46,11,.125,2],walk:[1192.33,163.2,-1.46]},
   {name:'海天书店',view:[1415.7,235.6,1.68,11,.125,2],walk:[1416.39,229.55,1.68]}]}
]
export const schools=[...stations,...secondSchools,...additional,...urban].map(site=>{
 const {plan,street}=site
 return {...site,bounds:street.bounds,trees:[...plan.trees,...street.trees],spots:[...plan.spots,...(site.streetSpots||[])],
 buildings:[...plan.buildings,...street.buildings],blockers:[...plan.blockers,...street.blockers]}
})
export const schoolAt=(x,z)=>schools.findLast(s=>x>=s.bounds[0][0]&&x<=s.bounds[2][0]&&z>=s.bounds[0][1]&&z<=s.bounds[2][1])
export function buildSite(site){
 if(site.inTown)return site.build()
 const {bounds,plan}=site,orchard=site.key==='new'
 if(site.key!=='fifth')poly(orchard?'lawn':'paving',[bounds,plan.boundary],-.03,orchard?0xd4d597:0xdad7cd,orchard?9:5.4)
 poly('paving',[plan.boundary],site.key==='fifth'?.029:-.018,0xffffff,5.4)
 site.build()
 for(const line of fences[site.key])eachLine(line,(x,z,u,v,a,d)=>{
  box((x+u)/2,.26,(z+v)/2,d,.6,.32,0xaaa7a0,a,'build')
  for(let i=1;i<d;i+=6){
   const [m,n]=move(x,z,a,i)
   box(m,.585,n,1.3,.09,.36,0xe5a440,a,'detail')
  }
 },false)
}
