import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {afloatMode} from './navigation-water.js'
import {placeOnRoad} from './arches.js'
const {cos,sin,abs,PI,min,sqrt}=Math
const black=0x18232b,rubber=0x15191e,metal=0x9eaeb1,leather=0x704537,skin=0xb87e5d,cream=0xffefd3
const mats=new Map(),vector=new T.Vector3(),up=new T.Vector3(0,1,0)
function obj(parent,geo,c,x=0,y=0,z=0){
 if(!mats.has(c))mats.set(c,new T.MeshStandardMaterial({color:c,roughness:c===metal?.29:.54,metalness:c===metal?.5:.09,side:T.DoubleSide}))
 const o=new T.Mesh(geo,mats.get(c));parent.add(o);o.position.set(x,y,z);o.castShadow=true;return o
}
const box=(g,c,x,y,z,w,h,d,r=.025)=>obj(g,new RoundedBoxGeometry(w,h,d,2,r),c,x,y,z)
function oval(g,c,x,y,z,l,h,w){
 const o=obj(g,new T.SphereGeometry(1,24,16),c,x,y,z);o.scale.set(l,h,w);return o
}
function rod(g,c,r,a,b,t=r){
 const o=obj(g,new T.CylinderGeometry(t,r,1,12),c)
 function connect([x,y,z],[u,v,w]){
  vector.set(u-x,v-y,w-z)
  o.position.set((u+x)/2,(v+y)/2,(w+z)/2);o.scale.y=vector.length();o.quaternion.setFromUnitVectors(up,vector.normalize())
 }
 connect(a,b);return connect
}
function group(parent,x=0,y=0,z=0){
 const o=new T.Group();parent.add(o);o.position.set(x,y,z);return o
}
function rider(g,bike,boat){
 const y=boat?.67:bike?.94:.83,x=boat?-.71:bike?-.155:-.215
 const jacket=boat?0xe87436:bike?0x225f61:0x243349,jeans=0x263045
 const body=group(g,x,y);body.rotation.z=boat?-.09:bike?-.42:-.36
 oval(body,jeans,0,0,0,.148,.11,.175)
 rod(body,jacket,.142,[0,0,0],[0,.406,0],.195)
 oval(body,jacket,0,.405,0,.172,.115,.225)
 rod(body,skin,.066,[0,.43,0],[.03,.58,0])
 oval(body,skin,.051,.629,0,.112,.144,.104)
 oval(body,boat?black:cream,.028,.696,0,.151,.115,.135)
 oval(body,boat?black:bike?cream:0xd58039,.112,.715,0,.13,.018,.125)
 oval(body,0x18323e,.142,.645,0,.059,.046,.111)
 if(!boat&&!bike)oval(body,cream,-.028,.617,0,.123,.136,.131)
 const legs=[]
 for(const k of [-1,1]){
  const wrist=boat?[-.185,.979,k*.147]:bike?[.388,1.027,k*.289]:[.397,1.017,k*.333]
  const elbow=[x+.17,y+.178,k*.266],hip=[x,y,k*.108]
  rod(g,jacket,.079,[x+(boat?.03:.15),y+.382,k*.169],elbow,.054);oval(g,jacket,...elbow,.055,.059,.057)
  rod(g,jacket,.056,elbow,wrist,.039);oval(g,boat?skin:black,...wrist,.072,.055,.044)
  const thigh=rod(g,jeans,.088,hip,elbow,.064),shin=rod(g,jeans,.064,elbow,wrist,.044)
  const knee=oval(g,jeans,0,0,0,.064,.066,.067),foot=box(g,black,0,0,0,.223,.106,.104,.042)
  legs.push(t=>{
   const ankle=boat?[-.26,.34,k*.145]:bike?[.17*k*cos(t)-.03,.385+.17*k*sin(t),k*.141]:[-.087,.356,k*.214]
   const a=ankle[0]-x,b=ankle[1]-y,h=sqrt(Math.max(0,.407**2/(a*a+b*b)-.25))
   const mid=[x+a*.5-b*h,y+b*.5+a*h,k*(boat?.16:bike?.145:.202)]
   knee.position.set(...mid);thigh(hip,mid);shin(mid,ankle)
   foot.position.set(ankle[0]+.056,ankle[1]-.018,ankle[2])
  })
 }
 return t=>legs.forEach(f=>f(t))
}
function cycle(g,bike){
 const d=bike?.5575:.7185,R=bike?.346:.32,t=bike?.025:.082,paint=bike?0xd88934:0x99352c
 const wheels=[]
 for(const k of [-1,1]){
  const hub=group(g,d*k,R),spin=group(hub);wheels.push({hub,spin})
  const ring=(r,t,c)=>obj(spin,new T.TorusGeometry(r,t,12,48),c)
  ring(R-t,t,rubber);ring(R-1.95*t,.014,metal)
  if(!bike){ring(.12,.019,metal);ring(R-t*1.61,.009,paint)}
  rod(spin,metal,.042,[0,0,-.087],[0,0,.087])
  for(let i=0,n=bike?24:7;i<n;i++)rod(spin,bike?metal:black,bike?.003:.02,[0,0,0],[(R-t)*cos(i*2*PI/n),(R-t)*sin(i*2*PI/n),0])
 }
 const top=[-.151,.834,0],neck=[.356,.849,0],bottom=[0,.31,0],rear=[-d,R,0]
 for(const [a,b]of [[rear,top],[rear,bottom],[bottom,top],[top,neck],[neck,bottom]])rod(g,paint,bike?.021:.043,a,b)
 for(const k of [-1,1]){
  rod(g,metal,bike?.014:.028,[d,R,k*(t+.022)],[.371,.915,k*(t+.023)])
  rod(g,black,.018,[.383,.976,0],[.4,1.025,k*(bike?.33:.39)])
 }
 rod(g,metal,.022,neck,[.383,.98,0])
 oval(g,cream,.453,.875,0,.063,bike?.038:.101,bike?.04:.134)
 oval(g,leather,-.172,bike?.866:.757,0,bike?.146:.329,.059,bike?.103:.154)
 const crank=group(g,0,.31)
 if(bike){
  for(const k of [-1,1]){
   rod(crank,metal,.013,[0,0,k*.09],[k*.17,0,k*.09])
   rod(crank,black,.024,[k*.17,0,k*.09],[k*.17,0,k*.189])
  }
  obj(crank,new T.TorusGeometry(.092,.01,8,32),metal,0,0,.073)
  for(const h of [-1,1])rod(g,black,.005,[-d,R+.04*h,.074],[0,.31+.09*h,.074])
 }else{
  oval(g,paint,.142,.789,0,.259,.165,.182);box(g,black,.037,.498,0,.383,.39,.359,.093)
  for(let i=0;i<7;i++)box(g,metal,.084,.49+i*.027,0,.21,.014,.384)
  for(const k of [-1,1]){
   rod(g,metal,.052,[-.914,.373,k*.176],[-.217,.287,k*.196])
   rod(g,black,.014,[.366,1,k*.326],[.341,1.195,k*.406])
   oval(g,black,.341,1.192,k*.406,.053,.046,.092)
  }
  oval(g,paint,-.528,.704,0,.297,.071,.172)
  oval(g,paint,.709,.643,0,.243,.051,.103)
 }
 oval(g,0xff3c2e,bike?-.318:-.801,bike?.786:.695,0,.029,.034,.064)
 const pedal=rider(g,bike,false)
 let phase=0
 return (v,a,dt)=>{
  g.rotation.x=-a*min(1,abs(v)*.23)*.58
  wheels[1].hub.rotation.y=-a
  for(const {spin} of wheels)spin.rotation.z-=v*dt/R
  phase-=v*dt*1.21;crank.rotation.z=phase;pedal(phase)
 }
}
function boat(g,fast){
 const paint=fast?0x157388:0x293d58
 const hull=[[-2.21,.758],[-1.62,.905],[-.48,.97],[.66,.935],[1.324,.776],[1.94,.48],[2.35,.23],[2.57,.023]]
 const band=(c,h,k,y,l)=>{
  const p=[]
  const point=(i,s,h,k)=>[hull[i][0],h+.15*Math.max(0,hull[i][0]-.89)**1.3,s*hull[i][1]*k]
  const face=(a,b,u,v)=>p.push(...a,...b,...u,...a,...u,...v)
  for(let i=1;i<hull.length;i++)for(const s of [-1,1])face(point(i-1,s,h,k),point(i,s,h,k),point(i,s,y,l),point(i-1,s,y,l))
  for(const i of [0,hull.length-1])face(point(i,-1,h,k),point(i,1,h,k),point(i,1,y,l),point(i,-1,y,l))
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.computeVertexNormals();obj(g,geo,c)
 }
 band(black,-.39,.26,.048,.79);band(paint,.048,.79,.326,.98);band(cream,.326,.98,.471,1);band(black,.471,1,.51,1.014);band(cream,.51,1.014,.529,.805);band(cream,.529,.805,.168,.76);band(0xa56743,.168,.76,.168,-.76)
 for(const x of [-1.52,-.696,...(fast?[]:[.805])]){
  box(g,cream,x,.449,0,.46,.252,1.207,.088);box(g,cream,x-.225,.658,0,.14,.409,1.205,.064)
  box(g,leather,x-.144,.666,0,.021,.105,1.161)
 }
 box(g,cream,.131,.601,0,.41,.542,1.32,.07)
 box(g,0x417283,.19,1.013,0,.06,.353,1.352).rotation.z=.405
 rod(g,metal,.019,[.118,1.18,-.707],[.118,1.18,.707])
 obj(g,new T.TorusGeometry(.16,.017,8,28),black,-.166,.924,0).rotation.y=PI/2
 box(g,black,-2.303,.376,0,.421,.856,.49,.12)
 box(g,metal,-2.313,.51,0,.43,.044,.502)
 for(const k of [-1,1]){
  rod(g,metal,.021,[-2,.592,.771*k],[-.83,.592,.918*k])
  oval(g,k>0?0x3fff90:0xff6141,1.434,.579,k*.643,.115,.044,.061)
  if(!fast){
   for(const x of [-1.852,-.945,.936])rod(g,metal,.023,[x,.516,k*.716],[x,.835,k*.716])
   rod(g,metal,.028,[-1.852,.835,k*.716],[.936,.835,k*.716])
  }
 }
 rider(g,false,true)(0)
 const wake=group(g.parent),foam=new T.MeshBasicMaterial({color:0xe0faf6,transparent:true,depthWrite:false})
 for(let i=0;i<36;i++){
  const o=new T.Mesh(new T.CircleGeometry(1,14),foam)
  wake.add(o);o.rotation.x=-PI/2
 }
 return (v,a,dt,time)=>{
  const f=min(1,abs(v)*.1)
  g.position.y=.033*sin(time*2.6)+.04*f
  g.rotation.x=.018*sin(time*2.2)+a*f*.13;g.rotation.z=.013*sin(time*2)+f*.045
  foam.opacity=.42*f;wake.visible=f>.028;wake.rotation.y=a*.22
  wake.children.forEach((o,i)=>{
   const t=(time*.93+Math.floor(i/2)/18)%1
   o.position.set(-1.55-6*t,.044+.005*cos(i),(.7+t*(1.42+.17*sin(i)))*(i%2?1:-1))
   o.scale.set(.26+t*.22,.21*(1-t),1)
  })
 }
}
export function transports(scene){
 const models=new Map()
 return (s,p,y,dt,t,visible)=>{
  for(const {root}of models.values())root.visible=false
  const id=s.transport
  if(id==='car'||!visible)return
  const water=afloatMode(id)
  if(!models.has(id)){
   const root=group(scene),body=group(root);root.name=id
   models.set(id,{root,update:water?boat(body,id==='speedboat'):cycle(body,id==='bike')})
  }
  const {root,update}=models.get(id)
  root.visible=true;root.position.set(p.x,y,p.z)
  if(water)root.rotation.y=-p.a
  else placeOnRoad(root,p.x,p.z,p.a)
  update(s.walk?0:s.speed,s.walk?0:s.steer,dt,t)
 }
}
