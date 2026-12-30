// The renderer, simulator, and camera must agree about which props remain at new junctions.
import {onPaving} from './civic-space.js'
import compounds from './compounds.json' with {type:'json'}
import park from './parks.json' with {type:'json'}
import lanes from './lanes.json' with {type:'json'}
import district from './district.json' with {type:'json'}
import {furniture as raw} from './furniture.js'
import {roadBoards as signs} from './furniture.js'
import {containsRoad} from './routes.js'
export {cornerLight} from './furniture.js'
export const roadBoards=signs.filter(([x,z])=>!containsRoad(x,z,.22))
function exclude(a,k){
 const gone=new Set([...(park.remove[k]??[]),...(lanes.remove[k]??[]),...compounds.remove[k]])
 return a.filter(([x,z],i)=>!gone.has(i)&&!(['trees','lights'].includes(k)&&(x< -1160&&Math.abs(z-96)<14.6||z>815&&Math.abs(x+540)<14.6)))
}
// Preserve source IDs through the exclusion pass. The entrance sightline
// passes between the two remaining kerbside trees at the mall junction.
export const furniture=exclude(raw,'furniture').filter(([k,x,z])=>!onPaving('furniture',x,z)&&!(k==='tree'&&x===18.11&&z===11.69))
 // Keep the same avenue trees but set the crown outside the classroom entrance.
 .map(pt=>pt[0]==='tree'&&pt[1]===-345.96&&pt[2]===-302.12?['tree',-341.51,-302.04,...pt.slice(3)]:pt)
export const trees=exclude(district.trees,'trees').filter(([x,z])=>!onPaving('trees',x,z))
 .map(pt=>pt[0]===-110.03&&pt[1]===788.33?[-106.03,788.27,...pt.slice(2)]:pt[0]===-124.03&&pt[1]===788.54?[-126.7,788.58,...pt.slice(2)]:pt)
export const lights=exclude(district.lights,'lights')

export const yardTrees=exclude(park.trees,'yard').filter(([,x,z])=>!onPaving('yard',x,z))
