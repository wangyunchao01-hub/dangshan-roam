import data from './data.json' with {type:'json'}
// Move generated trees and lanterns along their own kerbs to clear shop entrances.
const shifts=new Map([[-4.66,3.9],[-130.63,-3.0],[-162.13,-3.1],[-30.53,3.06],[16.71,-3.7],[17.42,2.1]])
// The far bank now has real roads and its own vegetation layer. Keep original
// island landscaping, and exclude obsolete background trees on the new streets.
import {inside} from './inside.js'
export const furniture=data.decor.filter(([k,x,z])=>k!=='park'||inside(x,z,data.land)||data.islets.some(p=>inside(x,z,p))).map(item=>{
 const [kind,x,z,a,s]=item,t=shifts.get(x)
 if(!t || ![97.09,36.27,11.3,-284.25,106.96,118.13].includes(z))return item
 return [kind,x+t*Math.cos(a),z+t*Math.sin(a),a,s]
})

// Both visible boards and physical poles use this same list.
export const swSignal=[-10.16,20.62]
export const cornerLight=[35.7,300.3]
const {sin,cos,PI}=Math
export const roadBoards=[
 [-11.94,-15.8,-.055,'芒 砀 路'],[15.8,11.6,PI/2,'人 民 路'],[-18.17,11.49,-PI/2,'芒砀中路'],[10.54,-15.37,-.055,'芒 砀 路'],
 [-35.47,-321.73,-.05,'北关桥'],[25.1,340,0,'南关桥'],[510,-3,PI/2,'东关桥'],[-545,11.8,PI/2,'西关桥'],
 ...data.signs.map(([x,z,a,n,w])=>{
  if(n==='北河东路')return [-10.32,-294.32,-.165,n]
  if(n==='治安街')return [.68,-222.08,-.04,n]
  return [x-8.5*cos(a)-(w/2+.87)*sin(a),z-8.5*sin(a)+(w/2+.87)*cos(a),a+PI/2,n]
 })
]
