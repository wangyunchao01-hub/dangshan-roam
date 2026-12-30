import {driveBothWays} from './drive-check.mjs'
import {route} from './src/routes.js'
import survey from './src/survey.json' with {type:'json'}
import assert from 'node:assert/strict'
const blocks=Object.values(survey.ziwei.blocks)
assert.equal(blocks.length,26)
assert(blocks.every(b=>b.reserve>0&&b.paths===b.doors.length))
const held=survey.excluded.filter(r=>r[0].startsWith('紫薇'))
assert.equal(held.length,3)
for(const [,,p] of held){
 const points=route(...p[0],...p.at(-1))
 assert(points.length>3)
 const dist=points.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-points[i][0],z-points[i][1]),0)
 assert(dist>100,'跨河捷径 '+dist)
}
driveBothWays([
 ['北侧中入口至河岸',[-252.976,-932.343],[-231,-781]],
 ['北侧西入口至楼间',[-330.675,-932.499],[-203,-898]],
 ['东北侧横路',[-111,-868],[-241,-851]],
 ['宴嬉路至西岸弯道',[-345.46,-658.38],[-550,-737]],
 ['西南两侧支路',[-488,-668],[-382,-706]],
 ['宴嬉路至东段河岸',[-289.416,-673.206],[-157,-752]],
 ['东侧沿岸支路',[-297,-728],[-109,-751]]
],5.3)
