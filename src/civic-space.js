// One set of boundaries for the ground mesh, plants, maps and collisions.
// Keep the original park arrays and their feature indices stable.
import park from './parks.json' with {type:'json'}
import cuts from './civic-ground.json' with {type:'json'}
const revised=key=>park[key].flatMap((p,i)=>cuts.yield[key][i]??[p])
const cleared=Object.fromEntries(Object.entries(cuts.remove).map(([k,list])=>[k,new Set(list.map(p=>p.join(',')))]))
export const onPaving=(k,x,z)=>cleared[k].has(x+','+z)
export default {
 ...park,lawn:revised('lawn'),yards:revised('yards'),joints:cuts.joints,courts:cuts.courts,paved:cuts.paved,
 flowers:park.flowers.filter(([x,z])=>!onPaving('flowers',x,z))
}
