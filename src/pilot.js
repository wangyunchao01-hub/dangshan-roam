import * as T from 'three'
import survey from './survey.json' with {type:'json'}
import data from './data.json' with {type:'json'}
import {tex,box,wall,move} from './geom.js'
const rows=survey.info.slice(data.bld.length)
const nums=rows.map(([,n])=>n).filter(n=>/^\d+$/.test(n))
export function pilotMaterials(){
 const map=tex(1024,1024,(c)=>{
  c.fillStyle='#144b57';c.fillRect(0,0,1024,1024)
  nums.forEach((n,k)=>{
   c.save();c.translate((k%4)*256,(k>>2)*128)
   c.strokeStyle='#f3ebcd';c.lineWidth=4;c.strokeRect(6,6,244,116)
   c.font='bold 84px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fffde6';c.fillText(n,127,68)
   c.restore()
  })
 },false)
 return {blockNo:new T.MeshLambertMaterial({map,side:T.DoubleSide})}
}
export function pilotTrim(p,f,i){
 const name=rows[i]?.[1]
 if(!name)return
 const [[x,z],[u,v],[a,b]]=p,h=f*3.08+1.1,angle=Math.atan2(v-z,u-x),len=Math.hypot(u-x,v-z),dep=Math.hypot(a-u,b-v)
 const at=(l,d)=>move(x,z,angle,l,d)
 const prism=(l,d,y,w,r,t,col)=>{
  const [px,pz]=at(l,d);box(px,y,pz,w,t,r,col,angle,'detail')
 }
 for(const d of [.12,dep-.12])prism(len/2,d,h+.14,len,.24,.28,0xd6d0bc)
 for(const l of [.12,len-.12])prism(l,dep/2,h+.14,.24,dep,.28,0xd6d0bc)
 const k=nums.indexOf(name)
 if(k>=0){
  const j=k%4,m=k>>2,uv=[(256*j+2)/1024,1-(128*m+126)/1024,(j*256+254)/1024,1-(m*128+2)/1024]
  for(const t of [1,-1]){
   const [px,pz]=at(t>0?len+.09:-.09,dep*.5)
   wall('blockNo',px,pz,angle+t*Math.PI/2+Math.PI,2.35,h-3.12,1.18,0xffffff,uv)
  }
 }
}
export const detailed=i=>Boolean(rows[i]?.[1])

// Lightweight raised sills and paired doors within the measured canopy projection.
export function pilotDoor(x,z,a,mid){
 const slab=(t,y,d,w,h,b,c,m='detail')=>{
  const [u,v]=move(x,z,a,mid+t,-d)
  box(u,y,v,w,h,b,c,a,m)
 }
 for(const s of [-1,1]){
  slab(s*1.52,1.55,.183,.28,3.08,.29,0xbdada0)
  slab(s*.594,1.6,.205,1.04,2.22,.048,0x54717a)
  slab(s*.594,1.65,.235,.992,.057,.047,0xcad6d1)
  slab(s*.139,1.37,.268,.045,.43,.06,0xe3dcc0)
  slab(s*.594,.49,.223,1.02,.29,.049,0x35444a)
 }
 slab(0,.075,.714,3.49,.16,.766,0xb5b1a6)
 slab(0,.212,.473,3.18,.122,.65,0xd9d2c3)
 slab(0,2.841,.203,2.65,.134,.2,0x3c4c4c)
 slab(0,3.178,.61,4.46,.116,1.145,0xe4d9cc)
 slab(0,3.106,.737,.83,.035,.245,0xffedcc,'glow')
 slab(1.514,1.5,.359,.206,.32,.093,0x273739)
}
