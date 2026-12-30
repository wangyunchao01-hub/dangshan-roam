import {px} from './landmark-plan.js'
import {move} from './geom.js'
// First stall centre, direction of the kerb, stall count and occupied indices.
// Keep the central terrace and the drop-off outside the parking rows.
export const courtRows=[
 [108,-657,.038,10,[0,2,5,6,8]],
 [106,-637,.038,10,[1,4,5,8]],
 [112,-606,.038,9,[1,3,5]],
 [50,-536,1.59,11,[0,2,4,5,9]],
 [9,-665,0,12,[0,5,7,9]],
 [...px(303,790),.11,13,[0,4,9]],
 [...px(686,841),.11,23,[2,8,14,16,21]]
]
export function* stalls(){
 for(const [u,v,a,n,cars] of courtRows){
  for(let i=0;i<n;i++){
   const [x,z]=move(u,v,a,i*2.72)
   yield {x,z,a,y:u<500?.031:-.015,occupied:cars.includes(i),first:i===0}
  }
 }
}
