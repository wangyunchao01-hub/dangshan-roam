import * as T from 'three'
export const {sin,cos,PI,abs,hypot,floor,min,max,atan2,sqrt}=Math
export const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v))
let seed=19280430
export function rnd(){seed=1664525*seed+1013904223>>>0;return seed/4294967296}
export const pick=a=>a[floor(rnd()*a.length)]
export const move=(x,z,a,d,t=0)=>[x+d*cos(a)-t*sin(a),z+d*sin(a)+t*cos(a)]
export function eachLine(p,cb,loop=true){for(let i=0;i<p.length-(loop?0:1);i++){
 let [x,z]=p[i],[u,v]=p[(i+1)%p.length],a=atan2(v-z,u-x),d=hypot(u-x,v-z)
 if(d>.02)cb(x,z,u,v,a,d,i)
}}
export function tex(w,h,draw,repeat=true){
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;let ctx=canvas.getContext('2d')
 draw(ctx,w,h)
 const t=new T.CanvasTexture(canvas); t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
 return t
}
let mats,cache={},groups
// Advance the original facade RNG sequence without uploading the old meshes.
export function discardGeometry(draw){
 const saved=groups
 try{groups=new Map();draw()}finally{groups=saved}
}
// Keep each original as a distance model. Build at the same point in the
// generator sequence so that procedural street furniture stays in place.
const baselines=new Map()
export function separate(name,draw){
 const saved=groups,node=new T.Group()
 node.name=name+'_Distant'
 try{
  groups=new Map();draw()
  baselines.set(name,{node,update:finish(node)})
 }finally{groups=saved}
}
export function takeBaseline(name){
 const item=baselines.get(name)
 baselines.delete(name)
 return item
}
export function begin(mat){mats=mat;groups=new Map()}
const col=c=>cache[c]||(cache[c]=new T.Color(c))
function get(m,x,z){
 const cell=['outer','board','lampPost','glow','paint','paving','build','compoundWall','compoundBoard'].includes(m)?325:155
 let key=m+'_'+floor((x+64)/cell)+'_'+floor((z+64)/cell)
 let g=groups.get(key)
 if(!g){g={m,p:[],uv:[],c:[],ind:[]};groups.set(key,g)}
 return g
}
function push(g,x,y,z,c,u,v,k){
 g.p.push(x,y,z);g.uv.push(u,v);g.c.push(c.r*k,c.g*k,c.b*k)
}
export function quad(m,a,b,c,d,color,uv=[0,0,1,1],ao=1){
 let g=get(m,a[0],a[2]),k=g.p.length/3,t=col(color),[l,h,r,w]=uv
 push(g,...a,t,l,h,ao);push(g,...b,t,r,uv[4]??h,ao);push(g,...c,t,r,w,1);push(g,...d,t,l,w,1)
 g.ind.push(k,k+1,k+2,k,k+2,k+3)
}
// A narrow courtyard can make the ear cutter bridge the wrong side of a
// hole. Retry in a rotated coordinate frame. The actual vertices stay fixed.
export function surfaceTriangles(paths){
 const cut=p=>T.ShapeUtils.triangulateShape(p[0],p.slice(1))
 let tris=cut(paths)
 if(paths.length===1)return tris
 const vertices=paths.flat()
 const area=paths.reduce((sum,p,i)=>sum+(i?-1:1)*abs(T.ShapeUtils.area(p)),0)
 const error=faces=>{
  let sum=0
  for(const [i,j,k] of faces){
   const a=vertices[i],b=vertices[j],c=vertices[k]
   sum+=abs((b.x-a.x)*(c.y-a.y)-(c.x-a.x)*(b.y-a.y))
  }
  return abs(sum*.5-area)
 }
 let delta=error(tris)
 for(let n=0;n<3&&delta>1e-6;n++){
  paths=paths.map(p=>p.map(v=>new T.Vector2(v.y,-v.x)))
  const next=cut(paths),d=error(next)
  if(d<delta){tris=next;delta=d}
 }
 return tris
}
export function poly(m,rings,y,color,scale=1,uv=null){
 let paths=rings.map(p=>p.map(([x,z])=>new T.Vector2(x,z)))
 let tris=(m==='paving'||m==='road'||m==='lawn')?surfaceTriangles(paths):T.ShapeUtils.triangulateShape(paths[0],paths.slice(1))
 let g=get(m,0,0),c=col(color),k=g.p.length/3
 for(let path of paths)for(let {x,y:z} of path)push(g,x,y,z,c,...(uv?uv(x,z):[x/scale,-z/scale]),1)
 for(let t of tris)g.ind.push(k+t[2],k+t[1],k+t[0])
}
export function panel(m,x,z,u,v,y,h,c,uv,ao){
 quad(m,[x,y,z],[u,y,v],[u,y+h,v],[x,y+h,z],c,uv,ao)
}
export function wall(m,x,z,a,w,y,h,c,uv,ao){
 panel(m,...move(x,z,a,-w/2),...move(x,z,a,w/2),y,h,c,uv,ao)
}
export function patch(m,x,y,z,w,d,a,c,uv){
 let J=(u,v)=>[x+cos(a)*u-sin(a)*v,y,z+sin(a)*u+cos(a)*v]
 quad(m,J(-w/2,d/2),J(w/2,d/2),J(w/2,-d/2),J(-w/2,-d/2),c,uv)
}
export function box(x,y,z,w,h,d,c,a=0,m='solid'){
 let q=w/2,t=d/2,cs=cos(a),sn=sin(a),b=y-h/2,e=y+h/2
 const P=(i,j,o)=>[x+i*cs-j*sn,o,z+i*sn+j*cs]
 let A=P(-q,t,b),B=P(q,t,b),C=P(q,-t,b),D=P(-q,-t,b),E=P(-q,t,e),F=P(q,t,e),G=P(q,-t,e),H=P(-q,-t,e)
 quad(m,A,B,F,E,c);quad(m,B,C,G,F,c);quad(m,C,D,H,G,c);quad(m,D,A,E,H,c);quad(m,E,F,G,H,c);quad(m,D,C,B,A,c)
}
export function pole(x,y,z,u,h,v,r,c,n=6,r2=r,m='solid'){
 const axis=new T.Vector3(u-x,h-y,v-z).normalize(),V=new T.Vector3(abs(axis.y)<.8?0:1,abs(axis.y)<.8?1:0,0).cross(axis).normalize(),W=new T.Vector3().crossVectors(axis,V)
 let L=[],U=[]
 for(let i=0;i<n;i++){
  let a=i*PI*2/n,p=V.clone().multiplyScalar(cos(a)).addScaledVector(W,sin(a))
  L.push([x+p.x*r,y+p.y*r,z+p.z*r]);U.push([u+p.x*r2,h+p.y*r2,v+p.z*r2])
 }
 for(let i=0;i<n;i++){let j=(i+1)%n;quad(m,L[i],L[j],U[j],U[i],c)}
}
export function finish(scene,process,batch){
 process?.(groups)
 let objects=[]
 for(const g of groups.values()){
  const geo=new T.BufferGeometry()
  for(const [k,v,l] of [['position',g.p,3],['uv',g.uv,2],['color',g.c,3]])geo.setAttribute(k,new T.Float32BufferAttribute(v,l))
  geo.setIndex(g.ind);geo.computeVertexNormals();geo.computeBoundingSphere()
  const mesh=new T.Mesh(geo,mats[g.m])
  mesh.castShadow=['jtSteel','jtOak','solid','build','compoundWall','outer','oldTile','oldStone','schoolPanel','marketFront','metalTile','detail','roof','facade','shops','leaf','tree','sign'].includes(g.m)
  mesh.receiveShadow=!['glow','ao'].includes(g.m)
  mesh.name=g.m;scene.add(mesh)
  if(batch)mesh.userData.region=batch
  if(['outer','lampPost','board','detail','sign','tree','leaf','glow','ao','shops','jtSteel','jtOak','jtBulb'].includes(g.m))objects.push(mesh)
 }
 groups.clear()
 return (x,z,h)=>{for(let o of objects){
  let b=o.geometry.boundingSphere,s=h>60?280:(o.name==='ao'||o.name==='detail'?128:222)
  if(o.name==='outer'){o.visible=h>82||hypot(x-b.center.x,z-b.center.z)<765+b.radius;continue}
  o.visible=h>125?o.name==='shops'||o.name==='sign':hypot(x-b.center.x,z-b.center.z)<s+b.radius
 }}
}
