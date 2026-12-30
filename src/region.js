import {landscapes} from './landmark-plan.js'
import {schoolLinks} from './school-links.js'
import district from './district.json' with {type:'json'}
import city from './data.json' with {type:'json'}
import {schools} from './satellites.js'
import lanes from './lanes.json' with {type:'json'}
export const baseRoads=[...city.roads,...district.roads]
export const cityNetwork=[...baseRoads,...lanes.roads]
export const network=[...cityNetwork,...schools.flatMap(s=>s.street.roads),...schoolLinks,...landscapes.flatMap(s=>s.street.roads)]
export function outerHeight(f,style){
 return style==='pavilion'?29.4:style==='old'?f*3.4+4.35:f*3.08+3.1
}
export {inside} from './inside.js'
