import {driveBothWays} from './drive-check.mjs'
import courts from './src/compounds.json' with {type:'json'}
import assert from 'node:assert/strict'
const gates=courts.gates.filter(g=>g[5].startsWith('在水一方'))
assert.equal(gates.length,4)
const paths=[
 ['北区南侧至西北弯道',[245.8,-1],[240,-97.6]],
 ['南区北侧至南端',[399,12],[392,152]],
 ['球场东弧至西北侧',[414,310],[340,179]],
 ['球场西弧至西侧',[402,310],[371,215]],
 ['东河南路支路',[487,132],[405,134]]
]
driveBothWays(paths)
