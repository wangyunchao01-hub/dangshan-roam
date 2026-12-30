// Static 32 m bins. The point query uses the original polygon rings and holes.
import {inside} from './inside.js'
const {floor,min,max}=Math
export const cell=(x,z)=>floor(x/32)*8192+floor(z/32)
export function bins(){
 const grid=new Map()
 function add(o,x,z,u=x,v=z){
  for(let i=floor(x/32);i<=floor(u/32);i++)for(let j=floor(z/32);j<=floor(v/32);j++){
   const key=i*8192+j
   if(!grid.has(key))grid.set(key,[])
   grid.get(key).push(o)
  }
 }
 const empty=[]
 return {grid,add,at:(x,z)=>grid.get(cell(x,z))||empty}
}
export function polygons(){
 const index=bins()
 function add(rings,value){
  const ring=rings[0],X=ring.map(p=>p[0]),Z=ring.map(p=>p[1])
  const l=min(...X),r=max(...X),t=min(...Z),b=max(...Z)
  index.add({ring,holes:rings.slice(1),value,l,r,t,b},l,t,r,b)
 }
 function at(x,z){
  for(const {ring,holes,value,l,r,t,b}of index.at(x,z)){
   if(x>=l&&x<=r&&z>=t&&z<=b&&inside(x,z,ring)&&!holes.some(h=>inside(x,z,h)))return value
  }
 }
 return {add,at}
}
