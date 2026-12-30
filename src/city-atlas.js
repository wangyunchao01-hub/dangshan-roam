// Pack the two satellite campuses into the unused row below the town.
// Keep all coordinates in metres, including the gutter between regions.
import {cityWide} from './jt-mode.js'
const main={x:-1536,z:-1280,w:2880,h:2304,u:0,v:0}
const old={x:1048,z:-358,w:774,h:794,u:0,v:2304}
const fresh={x:3400,z:-2000,w:984,h:984,u:800,v:2304}
const sights=[{x:2419,z:-1443,w:586,h:537,u:2780,v:2304},{x:950,z:-2030,w:800,h:1010,u:2880,v:0},{x:-4670,z:4000,w:697,h:670,u:2880,v:1024}]
const pilot={x:-160,z:-810,w:640,h:640,u:0,v:0}
const regions=cityWide?[main,old,fresh,{x:-1800,z:-1560,w:641,h:556,u:1800,v:2304},{x:-1404,z:-7,w:224,h:245,u:2460,v:2304},...sights]:[pilot]
const w=cityWide?3680:640,h=cityWide?3328:640
export function atlas(canvas,scale,paint){
 canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale)
 const g=canvas.getContext('2d')
 g.fillStyle='#000';g.fillRect(0,0,canvas.width,canvas.height)
 g.scale(canvas.width/w,canvas.height/h)
 for(const area of regions){
  const {x,z,u,v,w,h}=area
  g.save()
  g.beginPath();g.rect(u,v,w,h);g.clip();g.translate(u-x,v-z)
  paint(g,(a,b,r=0)=>a+r>=x&&a-r<x+w&&b+r>=z&&b-r<z+h,area!==main&&area!==pilot)
  g.restore()
 }
}
const cases=regions.slice(1).map(({x,z,u,v,w,h})=>
 `if(p.x>=${x}.&&p.y>=${z}.&&p.x<${x+w}.&&p.y<${z+h}.)return (p+vec2(${u-x}.,${v-z}.))/size;`).join('\n')
export const atlasUV=`
 vec2 cityUV(vec2 p){
  vec2 size=vec2(${w}.,${h}.);
  ${cases}
  ${cityWide?'if(p.x>=1344. || p.y< -1280.)return vec2(.98,.99);':''}
  return (p+vec2(${-regions[0].x}.,${-regions[0].z}.))/size;
 }`
export const detailFade=cityWide?'1.':'(1.-smoothstep(220.,305.,distance(jtSurfCoord.xz,vec2(160.,-490.))))'
