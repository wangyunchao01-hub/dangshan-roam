// WGS84 datum and axes match district.py. Stall and counter positions are
// interpretations. All collision outlines, lighting and geometry share this plan.
import {PI,move} from './geom.js'
const ring=(l,t,r,b)=>[[l,t],[r,t],[r,b],[l,b]]
const road=(name,w,...p)=>({name,w,p,kind:'satellite'})
const district=(key,name,bounds,center,roads)=>({key,name,bounds,center,street:{roads,buildings:[]},
 trees:[],buildings:[],blockers:[],walks:[],stalls:[],tables:[],plan:{boundary:bounds,fields:[],buildings:[]}})
export const wen=district('wenhua','文化街小吃街',ring(-151,14,-119,138),[-135,61],[])
export const jin=district('jinyue','金悦城夜市',ring(2420,-1442,3002,-885),[2680,-1100],[
 road('梨都西路',23,[2420,-1058],[2641,-1036],[2681,-1032],[2981,-1002]),
 road('宴嬉路',22,[2641,-1442],[2641,-1036],[2636,-905]),
 road('金悦城北侧路',12,[2641,-1300],[2923,-1300],[2923,-1007.8])
])
export const wenAt=z=>-137.3+(z-3.18)*5.86/136.76
const street=Math.atan2(136.76,5.86)
function stall(area,x,z,a,i,w,d){
 const at=(u,v)=>move(x,z,a,u,v)
 area.stalls.push({x,z,a,i,w,d})
 area.blockers.push([...at(-w/2+.13,0),...at(w/2-.13,0),d/2,2.53,'wall'])
 area.plan.fields.push([[at(-w/2,-d/2),at(w/2,-d/2),at(w/2,d/2),at(-w/2,d/2)],i%3?'#c88858':'#739b94'])
}
// Leave clear gaps at trees, driveway mouths, shop doors, backing spaces and crossing lanes.
for(const [side,offsets] of [[-1,[22,28,43,49,55,62,78,84,96,104,115,121]], [1,[24,32,45,51,61,67,77,85,97,102,115,122,130]]]){
 for(const [j,z] of offsets.entries()){
  stall(wen,wenAt(z)+side*5.87,z,street+(side<0?PI:0),side<0?j:(j+5)%15,2.8+(j%3)*.23,1.68)
 }
}
export const cables=[17,40.7,58,81,110.3,125.6]
for(const z of cables)for(const side of [-1,1]){
 const x=wenAt(z)+side*6.26
 wen.blockers.push([x,z,x,z,.14,7.25,'pole'])
}
for(const q of [-3.45,3.45])wen.walks.push([[wenAt(19)+q,19],[wenAt(133)+q,133]])
for(const [l,t,r,b,h,label] of [
 [2714,-1241,2820,-1158,19.25,'金悦城商业博览中心'],[2828,-1236,2899,-1168,16,'东馆'],
 [2842,-1149,2900,-1057,13,'沿街商业'],[2675,-1283,2790,-1256,12,'北街商铺'],
 ...Array.from({length:5},(_,i)=>[2463,-1272+i*41,2559,-1254+i*41,18.9,'西侧住宅']),
 ...Array.from({length:3},(_,i)=>[2584,-1260+i*61,2610,-1218+i*61,37.8,'沿街住宅']),
 ...Array.from({length:5},(_,i)=>[2680+60*i,-976+5*i,2731+60*i,-958+5*i,28.35,'路南住宅'])
]){
 const entry=[ring(l,t,r,b),h,label];jin.buildings.push(entry);jin.plan.buildings.push(entry)
}
for(let j=0;j<3;j++)for(const s of [-1,1]){
 const x=2681+j*49+s*7.35
 for(let i=0;i<11;i++){
  if(i===5)continue
  stall(jin,x,-1134+i*6.62,s>0?PI/2:-PI/2,(i+3*j+(s>0?6:0))%16,4.64,3.07)
 }
 for(const k of [2.4,4.3])jin.walks.push([[x-s*k,-1140],[x-s*k,-1061]])
}
// Western event forecourt and the pedestrian connection from the south.
for(const side of [-1,1]){
 const x=2681+side*7.35
 for(let i=0;i<9;i++){
  if(i===4)continue
  stall(jin,x,-1215+i*7.2,side>0?PI/2:-PI/2,(i*3+(side>0?0:10))%16,4.6,3.07)
 }
 for(const k of [2.65,4.7])jin.walks.push([[x-side*k,-1224],[x-side*k,-1143]])
 for(const z of [-1223,-1201,-1179,-1157])jin.blockers.push([2681+11*side,z,2681+11*side,z,.15,6,'pole'])
}
jin.walks.push([[2652,-1186],[2711,-1186]])
jin.blockers.push([2673,-1238,2689,-1238,4.55,6.95,'wall'])
jin.plan.fields.push([ring(2669,-1243,2693,-1233),'#7c6066'])
for(const x of [2706,2755,2804])for(const z of [-1130,-1119,-1108,-1091,-1080,-1069]){
 for(const s of [-1,1]){
  const u=x+s*3.4
  jin.tables.push([u,z])
  jin.blockers.push([u-.57,z,u+.57,z,1.16,1.02,'wall'])
 }
}
for(const z of [-1146,-1101,-1057])jin.walks.push([[2663,z],[2822,z]])
for(const x of [2670,2692,2719,2741,2768,2790]){
 for(const z of [-1060,-1085,-1110,-1135])jin.blockers.push([x,z,x,z,z===-1060?.37:.14,6,'pole'])
}
for(let j=0;j<15;j++)for(const x of [2624,2658])jin.trees.push(['tree',x,-1273+14*j,j*.2,1])
for(let j=0;j<17;j++){
 jin.trees.push(['tree',2441+10*j,-1038+1*j,.15*j,1])
 jin.trees.push(['tree',2665+14*j,-1014+1.4*j,.11*j,1])
}
for(const z of [-1130,-1112,-1088,-1071])for(const x of [2699,2748,2797,2818]){
 jin.trees.push(['tree',x,z,.23*z,1])
 jin.plan.fields.push([ring(x-1.3,z-2.1,x+1.3,z+2.1),'#729366'])
}
export const marketScenes=[
 [wen.name,[wenAt(36),36,street+.039,16,.073,1.99],[wenAt(19),19,street],[wenAt(23)-1.64,23,street-.102,.035]],
 [jin.name,[2730,-1101,-PI/2,24,.071,2.016],[2730,-1027.1,.09967],[2730,-1056,-PI/2,.09]]
]
