import {ShapeUtils,Vector2} from 'three'
import assert from 'node:assert/strict'
import lanes from './src/lanes.json' with {type:'json'}
import district from './src/district.json' with {type:'json'}
import updated from './src/civic-space.js'
import survey from './src/parks.json' with {type:'json'}

import {surfaceTriangles} from './src/geom.js'
const dump=process.argv.includes('--triangles'),result={}
const park=dump?survey:updated
for(const [name,layer] of Object.entries({...(!dump?{courts:park.courts,paved:park.paved}:{}),trunk:lanes.trunk,residential:lanes.residential,sidewalk:lanes.sidewalk,plaza:district.plaza,plazas:park.plazas,lawn:park.lawn,yards:park.yards})){
 let count=0,delta=0
 if(dump)result[name]=[]
 for(const rings of layer){
  const paths=rings.map(p=>p.map(([x,z])=>new Vector2(x,z)))
  const area=paths.reduce((a,p,i)=>a+(i?-1:1)*Math.abs(ShapeUtils.area(p)),0)
  const tris=surfaceTriangles(paths)
  if(dump)result[name].push(tris)
  const vertices=paths.flat()
  let drawn=0
  for(const [u,v,w] of tris){
   const a=vertices[u],b=vertices[v],c=vertices[w]
   drawn+=Math.abs((b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x))/2
  }
  count+=tris.length
  assert(tris.length,name+' 空几何')
  delta+=Math.abs(area-drawn)
  assert(Math.abs(area-drawn)<1e-6,name+' 地面三角形面积与边界不符 '+rings[0][0])
 }
 if(!dump)console.log(name,layer.length,'个地块',count,'个三角面，面积差合计',delta.toFixed(6),'m²')
}
if(dump)console.log(JSON.stringify(result))
