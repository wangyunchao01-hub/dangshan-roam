// Author each skeleton's cycle in metres, then bake rotations once on load.
// +Z is forward. Local +Y points from each limb joint towards its child.
// The posed keyframes never modify glTF accessors (some share backing arrays).
import * as T from 'three'
const {sin,cos,PI,sqrt,min,max}=Math, TAU=2*PI
const v=(...p)=>new T.Vector3(...p)
const Q=()=>new T.Quaternion()
const X=v(1,0,0),Y=v(0,1,0),Z=v(0,0,1),down=v(0,-1,0)
const roll=(axis,x)=>Q().setFromAxisAngle(axis,x)
const angles=(x,y,z)=>Q().setFromEuler(new T.Euler(x,y,z,'YXZ'))
const clamp=x=>min(1,max(0,x))
const ease=x=>(x=clamp(x),x*x*(3-2*x))
// Sample one arm in local stride time. Each hand trails the elbow through
// its reversal. The shoulder advances earlier as weight crosses the foot.
const reach=[.974,.911,.554,.107,-.384,-.806,-.986,-.936,-.602,-.153,.392,.812]
function swingAt(t){
 const x=t*12+12,i=Math.floor(x),k=x-i
 const at=n=>reach[(i+n)%12]
 return cubic(at(0),at(1),(at(1)-at(-1))*.5,(at(2)-at(0))*.5,k)
}
const stride=[1.285,1.234,1.235]
export const strideFor=a=>stride[a.jtLook%3]*a.size
function cubic(a,b,m,n,x){
 return a+(b-a)*x*x*(3-2*x)+x*(1-x)*(m*(1-x)-n*x)
}
// Stance lasts 61% of a cycle. Start on the heel, roll over the ball
// of the foot and lift the toe last. The ankle follows the shoe pivot.
function sole(t,L,unit){
 const front=L*.245,h=.081*unit
 function stance(k){
  const pitch=-.242*(1-ease(k/.098))+.765*ease((k-.393)/.237)
  const pivot=(pitch>0?-.154:.079)*unit
  return {z:front-L*k+h*sin(pitch)+pivot*(cos(pitch)-1),
   y:h*(cos(pitch)-1)-pivot*sin(pitch),pitch,flex:-max(0,pitch)*.91}
 }
 if(t<=.61)return stance(t)
 const a=stance(.61),b=stance(0),w=(t-.61)/.39
 // Heel comes up behind the body before the knee leads the swing leg.
 const y=w<.21?cubic(a.y,.159*unit,.018,0,w/.21):w<.86?
   cubic(.159*unit,.021*unit,0,-.026,(w-.21)/.65):
   cubic(.021*unit,b.y,-.006,0,(w-.86)/.14)
 const pitch=w<.15?cubic(a.pitch,.89,.08,0,w/.15):w<.87?
   cubic(.89,-.303,0,0,(w-.15)/.72):cubic(-.303,b.pitch,0,0,(w-.87)/.13)
 return {y,z:cubic(a.z,b.z,-.348,-.39*L,w)-.014*unit*sin(PI*w)**2,pitch,flex:a.flex*(1-ease(w/.24))}
}
function orient(bone,q){
 bone.quaternion.copy(bone.parent.getWorldQuaternion(Q()).invert().multiply(q))
}
const position=o=>o.getWorldPosition(v())
// Solve hip/knee/ankle with a forward pole and a small outward turn.
function aim(parent,dir,twist){
 const q=Q().setFromUnitVectors(down,dir.normalize())
 q.multiply(roll(Y,twist)).multiply(roll(Z,PI))
 orient(parent,q)
}
function leg(r,ankle,side,pitch,flex){
 const {thigh,calf,foot,toe}=r
 const origin=position(thigh),axis=ankle.clone().sub(origin),d=axis.length()
 axis.normalize()
 const A=calf.position.length(),B=foot.position.length()
 const u=min(A*.9992,(A*A+d*d-B*B)/(2*d)),h=sqrt(max(0,A*A-u*u))
 const knee=v(.073*side,0,1)
 knee.addScaledVector(axis,-knee.dot(axis)).normalize().multiplyScalar(h).addScaledVector(axis,u)
 aim(thigh,knee.clone(),.054*side)
 aim(calf,ankle.clone().sub(origin).sub(knee),.071*side)
 orient(foot,roll(X,pitch).multiply(r.footQ))
 orient(toe,roll(X,pitch+flex).multiply(r.toeQ))
}
// Correct cross-leg influences in the simplified meshes. Island membership
// below the crotch is more reliable than X alone for the inner trouser seam.
export function fitClothing(mesh,kind){
 const {geometry:g,skeleton}=mesh
 const {position:p,skinIndex:joint,skinWeight:weight}=g.attributes
 const parents=Array.from({length:p.count},(_,i)=>i)
 const root=i=>parents[i]===i?i:parents[i]=root(parents[i])
 const join=(a,b)=>parents[root(a)]=root(b)
 const indices=g.index.array
 const seen=new Map()
 const cutoff=kind===1?-.152:-.227
 const use=i=>kind===1||p.getY(i)<cutoff||p.getY(i)>.61
 for(let i=0;i<p.count;i++){
  if(!use(i))continue
  const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i)
  if(seen.has(key))join(i,seen.get(key))
  else seen.set(key,i)
 }
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
  const a=indices[i+j],b=indices[i+(j+1)%3]
  if(use(a)&&use(b))join(a,b)
 }
 const islands=new Map()
 for(let i=0;i<p.count;i++)if(use(i)){
  const id=root(i)
  const obj=islands.get(id)||{x:0,z:1,bottom:1,top:-1}
  obj.top=max(obj.top,p.getY(i));obj.bottom=min(obj.bottom,p.getY(i))
  obj.x+=p.getX(i);obj.z=min(obj.z,p.getZ(i))
  islands.set(id,obj)
 }
 const bones=skeleton.bones,thighs=['thigh_L','thigh_R'].map(k=>bones.findIndex(b=>b.name===k))
 for(let i=0;i<p.count;i++)if(use(i)){
  const island=islands.get(root(i))
  // Only the head/neck skin island extends from the neck seam to the
  // cheeks. Leave the hood, cap, hair and jacket collar at their full width.
  if(island.top>.927&&island.bottom>.62&&island.bottom<.69){
   const y=p.getY(i),x=p.getX(i)
   const taper=ease((y-.636)/.047)*(1-ease((y-.712)/.065))*(1-ease((Math.abs(x)-.086)/.039))
   p.setX(i,x*(1-.238*taper))
   p.setZ(i,p.getZ(i)*(1-.108*taper))
  }
  if(kind===1&&island.z<-.29){
   // Seat the lower back panel against the jacket and retain its straps.
   const dz=.031+.041*ease((.6-p.getY(i))/.47)
   p.setZ(i,p.getZ(i)+dz)
  }
  if(p.getY(i)>=cutoff)continue
  const side=+(kind===1?p.getX(i)<0:island.x<0)
  if(kind!==1&&p.getX(i)*(1-2*side)<0)p.setX(i,.007*(1-2*side))
  for(let j=0;j<4;j++)if(joint.getComponent(i,j)===thighs[1-side]&&weight.getComponent(i,j)>0){
   joint.setComponent(i,j,thighs[side])
  }
 }
 // Smooth only the upper inseams, welding duplicate UV vertices first.
 // A few seam triangles on the loose trousers cross the rest midline.
 if(kind!==2)return
 const ids=[],neighbors=new Map(),groups=new Map()
 for(let i=0;i<p.count;i++){
  const key=p.getX(i)+','+p.getY(i)+','+p.getZ(i)
  if(!groups.has(key))groups.set(key,i)
  ids[i]=groups.get(key)
 }
 for(let i=0;i<indices.length;i+=3)for(let j=0;j<3;j++){
  const a=ids[indices[i+j]],b=ids[indices[i+(j+1)%3]]
  if(!neighbors.has(a))neighbors.set(a,new Set())
  if(!neighbors.has(b))neighbors.set(b,new Set())
  neighbors.get(a).add(b);neighbors.get(b).add(a)
 }
 for(let pass=0;pass<6;pass++){
  const changes=[]
  for(const [i,around] of neighbors){
   const y=p.getY(i)
   if(y<-.40||y>-.125||Math.abs(p.getX(i))>.108)continue
   const m=v()
   for(const j of around)m.add(v().fromBufferAttribute(p,j))
   const q=v().fromBufferAttribute(p,i).lerp(m.multiplyScalar(1/around.size),.54)
   changes.push([i,q])
  }
  for(const [i,q] of changes)p.setXYZ(i,q.x,q.y,q.z)
 }
 for(let i=0;i<p.count;i++)if(i!==ids[i])p.setXYZ(i,p.getX(ids[i]),p.getY(ids[i]),p.getZ(ids[i]))

}
export function authorGait(scene,kind){
 scene.updateMatrixWorld(true)
 const mesh=scene.getObjectByProperty('isSkinnedMesh',true),bones=mesh.skeleton.bones
 const byName=Object.fromEntries(bones.map(b=>[b.name,b]))
 const hips=byName.hips,H=hips.position.y,unit=H/.938,L=stride[kind]
 const rest=bones.map(b=>[b,b.position.clone(),b.quaternion.clone()])
 const sides=[1,-1].map(s=>{
  const r={s}
  for(const name of ['foot','toe','thigh','calf','upperarm','forearm','hand','shoulder'])
   r[name]=byName[name+(s===1?'_L':'_R')]
  r.footQ=r.foot.getWorldQuaternion(Q());r.toeQ=r.toe.getWorldQuaternion(Q())
  r.floor=position(r.foot).y
  r.rest=r.shoulder.quaternion.clone()
  r.shoulder.position.y-=.011
  // Fingers in the source rest pose are splayed. Curl each phalanx
  // towards the palm, keeping a lighter bend on the index finger.
  for(const [finger,amount] of [['index',.8],['middle',1],['ring',1.08],['pinky',1.13]]){
   for(let j=1;j<=3;j++){
    const b=byName[finger+'_0'+j+(s===1?'_L':'_R')]
    b.quaternion.multiply(roll(X,-amount*[0,.42,.48,.32][j]))
   }
  }
  return r
 })
 const animated=bones.filter(b=>!/^eye|^jaw|^thumb/.test(b.name))
 function bake(walk){
  const count=walk?72:48,duration=walk?1:5
  const times=Array.from({length:count+1},(_,i)=>duration*i/count)
  const keys=new Map()
  for(const b of animated)keys.set(b,[])
  const motion=[]
  for(let i=0;i<=count;i++){
   const t=(i%count)/count,f=TAU*t,c=cos(f),s=sin(f)
   const yaw=walk?-.08*c:.013*s,tilt=walk?.041*sin(f-.27):.011
   const lift=walk?.016*cos(2*f-.69):0
   const step=walk?1:0
   hips.position.set(walk?.028*sin(f+.12):.011+.004*s,
     H-unit*(walk?.031+lift:.006+.0018*c),0)
   hips.quaternion.copy(angles(-.181,yaw,tilt))
   const forward=walk?[.044,.076,.064][kind]:.017
   const twist=walk?.081*cos(f-.23):-.022*s
   orient(byName.spine,angles(forward-.026,yaw*.52,tilt*.39))
   orient(byName.spine1,angles(forward+.049,twist*.45,tilt*.19))
   orient(byName.chest,angles(forward+.008*sin(2*f),twist,.015*s))
   orient(byName.neck,angles(.199+forward*.43,twist*.5,-.014*s))
   orient(byName.head,angles(.074+forward*.43+.014*sin(2*f-.15),walk?.022*c:.097*sin(f),-.009*s))
   for(const r of sides){
    const side=r.s,p=(t+(side<0?.5:0))%1
    const a=walk?sole(p,L,unit):{y:0,z:-.012+.033*side,pitch:0,flex:0}
    const ankle=v(side*unit*(walk?.063+.021*sin(PI*clamp((p-.61)/.39)):.1),r.floor+a.y,a.z)
    leg(r,ankle,side,a.pitch,a.flex)
    const swing=swingAt(p),lead=swingAt(p+.038),lag=swingAt(p-.046)
    const energy=[1,.94,.91][kind]*(side>0?1:.968)
    r.shoulder.quaternion.copy(r.rest).multiply(roll(Z,(-.181+.018*step*lead)*side))
    r.shoulder.quaternion.multiply(roll(Y,.048*step*lead*side))
    const arm=walk?-.169-.318*energy*swing:-.115+.016*s
    const elbow=walk?.349-.094*lag+.025*(1-lag*lag):.196
    const away=side*(kind===1?.145:.129)
    aim(r.upperarm,v(away,-cos(arm),sin(arm)),.117*side)
    aim(r.forearm,v(-side*(.035-.048*swing*step),-cos(arm+elbow),sin(arm+elbow)),.13*side)
    const wrist=arm+elbow-.132+.064*step*(swing-lag)+.039*sin(f-.39)*step*side
    aim(r.hand,v(-side*.136,-cos(wrist),sin(wrist)),.23*side)
   }
   motion.push(...hips.position.toArray())
   for(const [bone,samples]of keys)samples.push(...bone.quaternion.toArray())
  }
  const tracks=[new T.VectorKeyframeTrack('hips.position',times,motion)]
  for(const [b,q]of keys)tracks.push(new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,q).optimize())
  return new T.AnimationClip(walk?'walk':'idle',duration,tracks)
 }
 const result=[bake(true),bake(false)]
 // Preserve the two small clavicle offsets independently of all other bones.
 for(const clip of result)for(const r of sides)clip.tracks.push(new T.VectorKeyframeTrack(r.shoulder.name+'.position',[0],r.shoulder.position.toArray()))
 for(const [b,p,q] of rest){b.position.copy(p);b.quaternion.copy(q)}
 scene.updateMatrixWorld(true)
 return result
}
