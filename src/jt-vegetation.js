import {bridgeHeight} from './arches.js'
import {landscapeAt} from './landmark-plan.js'
import {nearLink} from './school-links.js'
// Jiatai park. Original procedural plants in metres. All trunks stay at the
// existing surveyed / inferred positions used by the collision and route code.
import {streetBeds} from './newStreet.js'
import {oldGardenBushes} from './oldHigh.js'
import {flowers} from './wanda.js'
import {gardenBushes} from './newHigh.js'
import district from './district.json' with {type:'json'}
import {inside} from './inside.js'
import {underLamps} from './jt-fill.js'
import * as T from 'three'
import park from './civic-space.js'
import {bins,polygons} from './city-index.js'
import {schoolAt,schools} from './satellites.js'
import {cityWide,jtWeight,jtLite} from './jt-mode.js'
import {containsRoad} from './routes.js'
const {sin,cos,PI,max,min,abs,hypot,floor,sqrt}=Math,TAU=PI*2
const v=(...p)=>new T.Vector3(...p), polar=(a,d,h)=>v(cos(a)*d,h,sin(a)*d)
function random(seed){
 return (a=0,b=1)=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return a+(b-a)*seed/4294967296}
}


// Four rows share a draw call. The branch structures run right up to the leaf
// stems, so canopy gaps leave naturally forked shadows in the understorey.
function atlas(){
 const canvas=document.createElement('canvas'),n=320,R=random(37342)
 canvas.width=canvas.height=n*4
 const g=canvas.getContext('2d'),choose=p=>p[floor(R(0,p.length))]
 function line(x,y,u,w,r,color){
  g.strokeStyle=color;g.lineWidth=r;g.beginPath();g.moveTo(x,y);g.lineTo(u,w);g.stroke()
 }
 function leaf(x,y,a,l,r,c){
  const dx=sin(a)*l,dy=-cos(a)*l,h=cos(a)*r,k=sin(a)*r
  g.fillStyle=c;g.beginPath();g.moveTo(x,y)
  g.quadraticCurveTo(x+dx*.31+h,y+dy*.31+k,x+dx,y+dy)
  g.quadraticCurveTo(x+dx*.61-h,y+dy*.61-k,x,y);g.fill()
  g.fillStyle='#f9ffbb35';g.fill()
  line(x,y,x+dx*.88,y+dy*.88,.62,'#34261777')
 }
 const colors=[
 ['#3f502d','#57612e','#606f35','#75833c','#677237','#819040','#adb658'],
 ['#29492b','#436032','#557c37','#687e32','#5c703a','#83923b','#b7b867'],
 ['#867225','#908127','#a48f31','#bc9a30','#ccac40','#d9b635','#ebd96a'],
 ['#663813','#9f4c1e','#ab501d','#dc742c','#ba5d23','#c58336','#c8992e']]
 function spray(palette,narrow=false,shrub=false){
  const stem=R(-23,23)
  for(let j=0;j<(shrub?17:12);j++){
   const f=j/(shrub?17:12),side=j%2?1:-1
   const x=160+f*stem,y=314-f*199,tx=160+side*R(53,132)*(1-.62*f**3),ty=max(27,y-R(62,186))
   line(160,318,x,y,4.3-f*3,'#54412c')
   let px=x,py=y
   for(let h=0;h<8;h++){
    const q=(h+1)/8,u=x+(tx-x)*q+sin(PI*q)*side*R(5,14),w=y+(ty-y)*q
    line(px,py,u,w,1.9-q,'#5e5436')
    const a=side*R(-.22,1.46),l=R(17,shrub?34:49)
    line(u,w,u+sin(a)*l,w-cos(a)*l,.98,'#7b7045')
    for(let m=0;m<(shrub||narrow?6:4);m++){
     const d=l*(m+1)/(shrub||narrow?6:4),size=R(10,shrub?22:25)
     leaf(u+sin(a)*d,w-cos(a)*d,a+(m%2?1:-1)*R(.43,1.67),size,size*R(.31,.65)*(narrow?.48:1),choose(palette))
    }
    px=u;py=w
   }
  }
 }
 for(let i=0;i<16;i++){
  g.save();g.translate(i%4*n,floor(i/4)*n)
  const m=i===6?0:5
  g.beginPath();g.rect(m,m,n-2*m,n-2*m);g.clip()
  if(i<4)spray(colors[i])
  if(i===4)spray(colors[0],true)
  if(i===5)for(let j=0;j<10;j++){
   const x=R(22,297),y=R(14,150),curve=R(-25,25),b=R(0,TAU)
   let px=x,py=320
   for(let k=1;k<=26;k++){
    const q=k/26,u=x+sin(q*5+b)*8+q*curve,w=318-(318-y)*q
    line(px,py,u,w,1.67-q,'#6f652e')
    leaf(u,w,PI+(k%2?1:-1)*R(.23,.92),R(16,30),R(4,7),choose(colors[0]))
    px=u;py=w
   }
  }
  if(i===6){
   g.fillStyle='#625449';g.fillRect(0,0,n,n)
   for(let k=0;k<1800;k++){
    const r=R(1,8),l=R(14,120),x=R(-5,330),y=R(-120,320),off=R(-12,12),phase=R(0,PI)
    let px=x,py=y
    for(let j=1;j<=8;j++){
     const u=x+off*j/8+sin(j+phase)*R(0,4),w=y+l*j/8
     line(px,py,u,w,r,choose(['#d8c29841','#dacda836','#3a332d55','#15171343']))
     line(px+r*.35,py,u+r*.35,w,1,'#220f0638');px=u;py=w
    }
   }
  }
  if(i===7)spray(colors[1],false,true)
  if(i===8||i===9){
   g.fillStyle=i===8?'#879348':'#a69650';g.fillRect(0,0,n,n)
  }
  if(i===10)for(let k=0;k<12;k++){
   const a=R(0,TAU),r=R(20,136)
   leaf(160+r*cos(a),160+r*sin(a),R(0,TAU),R(12,24),R(7,18),choose(['#986026','#90672e','#a57934','#c6a453','#73391b']))
  }
  if(i===11)spray(['#5f3122','#633720','#983c19','#773e20','#a34a23','#bb612e'],false,true)
  if(i>=12)spray(colors[i-12])
  g.restore()
 }
 // Colour bleed in transparent areas prevents dark fringes at reduced LOD.
 const buf=g.getImageData(0,0,canvas.width,canvas.height),px=buf.data
 for(let i=0;i<px.length;i+=4)if(!px[i+3]){px[i]=106;px[i+1]=113;px[i+2]=53}
 g.putImageData(buf,0,0)
 const t=new T.CanvasTexture(canvas)
 t.colorSpace=T.SRGBColorSpace
 return t
}

function buffers(){
 const position=[],normal=[],uv=[],color=[],motion=[],index=[]
 function vertex(p,n,t,u,w,k,wave=0){
  position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z)
  uv.push((t%4+.012+.976*u)/4,(3-floor(t/4)+.012+.976*w)/4)
  color.push(k,k,k);motion.push(wave)
  return motion.length-1
 }
 function limb(p,q,r,s,N,k){
  const axis=q.clone().sub(p).normalize(),X=v(0,0,1).cross(axis).normalize(),Z=axis.clone().cross(X)
  for(let i=0;i<=N;i++){
   const a=i*TAU/N,d=X.clone().multiplyScalar(cos(a)).addScaledVector(Z,sin(a))
   const b=vertex(p.clone().addScaledVector(d,r),d,6,i/N,0,k)
   vertex(q.clone().addScaledVector(d,s),d,6,i/N,1,k*1.12)
   if(i)index.push(b-2,b,b+1,b-2,b+1,b-1)
  }
 }
 function card(p,d,tangent,normal,slot,k,wind,bottom=0,base=.43){
  const i=motion.length
  for(const [a,b]of [[-1,0],[1,0],[1,1],[-1,1]]){
   const q=p.clone().addScaledVector(tangent,a*.5).addScaledVector(d,b)
   q.y=max(q.y,bottom)
   const n=normal.clone().addScaledVector(tangent,a*.19).normalize()
   vertex(q,n,slot,(a+1)/2,b,k*(b?1:base),wind*(b?1:.08))
  }
  index.push(i,i+1,i+2,i,i+2,i+3)
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [name,a,n] of [['position',position,3],['color',color,3],['uv',uv,2],['normal',normal,3],['motion',motion,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,n))
  g.setIndex(index)
  return g
 }
 // Each blade is a tapering, bent ribbon. Individual blade silhouettes
 // stay open in the foreground instead of resembling a solid grass clump.
 function blade(p,a,h,r,slot,k,tuft){
  const n=polar(a,.62,1).normalize(),d=polar(a+PI*.5,r,0)
  const m=p.clone().add(polar(a,tuft*.21,h*.62))
  const q=p.clone().add(polar(a,tuft,h)),i=motion.length
  vertex(p.clone().sub(d),n,slot,.4,.3,.33*k)
  vertex(p.clone().add(d),n,slot,.6,.3,.36*k)
  vertex(m.clone().addScaledVector(d,.69),n,slot,.6,.6,.86*k,.081)
  vertex(m.clone().addScaledVector(d,-.69),n,slot,.4,.6,.94*k,.081)
  vertex(q,n,slot,.5,.7,1.34*k,.23)
  index.push(i,i+1,i+2,i,i+2,i+3,i+2,i+3,i+4)
 }
 return {card,limb,blade,finish}
}

// Every distance band shares branch anchors and colour. Fine twigs and roots
// are omitted in the middle distance. Long-range silhouettes use broad sprays.
function crown(kind,lod){
 const {card,limb,finish}=buffers()
 const R=random(23711+kind*163),F=random(22138+kind)
 const willow=kind>=6,spreading=kind===0||kind===3||willow
 const slot=willow?4:kind===4?2:kind===5?3:kind%2
 const branches=spreading?11:9,h=willow?7.25:spreading?7.74:9.02
 const fork=R(2.25,3.14),width=willow?3.6:spreading?3.47:2.7
 const root=v(0,-.15,0),knot=v(R(-.21,.21),fork,R(-.21,.21)),top=v(R(-.94,.94),h-.48,R(-.95,.95))
 const t=knot.clone().lerp(root,.59).add(v(.025,.04,-.039))
 if(lod===0){
  for(let i=0;i<6;i++){
   const a=i*TAU/6+F(-.16,.16)
   limb(v(0,.4,0),polar(a,F(.29,.54),-.055),.13,.039,6,.67)
  }
  limb(root,t,.246,.174,12,.9);limb(t,knot,.175,.153,10,.9)
 }else limb(root,knot,.207,.152,5,.85)
 limb(knot,top,.159,.033,lod?4:8,.79)
 function spray(p,a,tilt,len,size,roll,id,brightness,swing=1){
  const axis=polar(a,cos(tilt),sin(tilt)),side=polar(a+PI*.5,size,0).applyAxisAngle(axis,roll)
  const n=v(p.x,p.y-h*.68,p.z).normalize().addScaledVector(axis,.66)
  n.y+=.61
  card(p,axis.multiplyScalar(len),side,n.normalize(),id,brightness,swing,id===5?2.77:3.18)
 }
 for(let i=0;i<branches;i++){
  const f=i/(branches-1),a=i*2.39996+R(-.31,.31)
  const radius=width*R(.82,1.17)*(1-f**4*.77)
  const base=knot.clone().lerp(top,f*.79)
  const end=polar(a,radius,(willow?4.54:3.93)*(1-f)+f*h+R(-.37,.39))
  const bend=base.clone().lerp(end,.52).add(polar(a+PI*.5,R(-.38,.36),R(-.07,.5)))
  if(lod===0){
   const elbow=base.clone().lerp(bend,.54).add(polar(a+1.25,.13,.112))
   const wrist=bend.clone().lerp(end,.62).add(polar(a-1.33,.16,-.09))
   limb(base,elbow,.097-f*.052,.081-f*.04,6,.75)
   limb(elbow,bend,.081-f*.04,.065-f*.031,5,.81)
   limb(bend,wrist,.063-f*.026,.037,4,.86)
   limb(wrist,end,.037,.014,4,.86)
  }else if(lod===1){
   limb(base,bend,.097-f*.052,.065-f*.031,4,.81)
   limb(bend,end,.063-f*.026,.019,4,.86)
  }else{
   spray(bend,a,.69,3.46,4.17,.77,slot,.86,.4)
   spray(bend,a-.73,1.17,3.39,3.8,-.64,slot,1.14,.4)
   if(willow&&f<.79)spray(end,a,-1.42,3.9,3.35,.27,5,.97)
   continue
  }
  for(let j=0;j<6;j++){
   const heading=a+(j%2?-1:1)*R(.44,1.76)
   const joint=bend.clone().lerp(end,R(.09,1))
   const tip=joint.clone().add(polar(heading,R(.46,1.21),R(-.57,.94)))
   const level=R(.72,1.32)*(.74+.39*f)
   if(!lod)limb(joint,tip,.035,.008,4,.72)
   for(let k=0;k<4;k++){
    const yaw=heading+2.4*k+F(-.53,.53),tilt=F(-.16,1.56)
    const reach=F(1.11,1.97),w=F(1.19,2.02),roll=F(-1.14,1.14)
    let id=slot
    if(!willow&&F()<.5)id+=12
    if(!lod||k<2)spray(tip,yaw,tilt,reach*(lod?1.18:1),w*(lod?1.31:1),roll,id,level)
   }
   if(willow&&f<.88&&j<5){
    for(let k=0;k<3;k++){
     const yaw=heading+k*2.01,tilt=F(-1.68,-1.21),l=F(1.96,3.68),r=F(-.26,.26)
     if(!lod||k===0)spray(tip,yaw,tilt,l,lod?1.62:1.07,r,5,level,1.39)
    }
   }
  }
 }
 return finish()
}

function vegetationMaterials(map,breeze,alphaTest,canopy=false){
 const material=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest,side:T.DoubleSide})
 const depth=new T.MeshDepthMaterial({map,depthPacking:T.RGBADepthPacking,alphaTest,side:T.DoubleSide})
 depth.onBeforeCompile=breeze
 material.customProgramCacheKey=()=>canopy?'jiatai-branches-v2':'jiatai-plants-v2'
 material.onBeforeCompile=shader=>{
  underLamps(shader)
  breeze(shader)
  // A subtle warm, translucent rim on thin leaves facing away from the sun.
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   #if NUM_DIR_LIGHTS > 0
    if (!(vMapUv.x>.5 && vMapUv.x<.75 && vMapUv.y>.5 && vMapUv.y<.75)) {
     float back=pow(max(0.,dot(-normalize(vViewPosition),directionalLights[0].direction)),3.);
     outgoingLight+=diffuseColor.rgb*vec3(1.0,.87,.45)*directionalLights[0].color*(.018+.16*back);
    }
   #endif
   #include <opaque_fragment>`)
 }
 return {material,depth}
}

export function pilotTrees(scene,breeze){
 const map=atlas(),R=random(8567221),groups=new Map(),spots=[]
 const grass=polygons()
 for(const rings of park.lawn)grass.add(rings,.008)
 if(cityWide){
  for(const rings of park.yards)grass.add(rings,.006)
  for(const s of schools)for(const [ring,color] of s.plan.fields){
   if(['#417a60','#729366','#608658','#5b8658'].includes(color))
    grass.add([ring],s.key==='new'?.033:color==='#5b8658'?.037:.024)
  }
 }
 const onLawn=grass.at
 function include(kind,x,z,a,s){
  if(jtWeight(x,z)<=R())return false
  const lawn=onLawn(x,z),willow=kind==='willow'
  const roll=R()
  const style=willow?6+floor(R(0,2)):kind==='bloom'?roll<.25?5:roll<.92?4:2:roll<.082?4:floor(R(0,4))
  const yaw=willow?-a-s*PI*.5+R(-.29,.29):R(0,TAU)
  const mature=lawn?R(.81,1.22):R(.98,1.18)
  const sy=max(.85,mature*R(.91,1.13)),sx=mature*R(.88,1.14)
  const mat=new T.Matrix4().makeRotationY(yaw).scale(v(sx,sy,mature*R(.87,1.17)))
  const site=schoolAt(x,z)
  mat.setPosition(x,bridgeHeight(x,z)+(lawn??(site||kind==='park'?.004:.126)),z)
  const tint=new T.Color(R(.85,1.21),R(.87,1.04),R(.87,1.16)).multiplyScalar(R(.9,1.18))
  if(!groups.has(style))groups.set(style,[])
  groups.get(style).push({x,z,mat,tint})
  if(lawn)spots.push({x,z,sx,style})
  return true
 }
 // Beyond the collision wall, keep a broken windbreak in the middle
 // distance. These are scenery only and never used as mapped objects.
 function windbreak(outline){
  const rnd=random(98341)
  for(let j=0;j<outline.length;j++){
   const [x,z]=outline[j],[u,w]=outline[(j+1)%outline.length]
   const d=hypot(u-x,w-z),dx=(u-x)/d,dz=(w-z)/d
   if(d<10)continue
   for(let t=4;t<d;t+=rnd(4,9)){
    const X=x+t*dx,Z=z+t*dz
    for(let k=0;k<3;k++){
     const off=[rnd(6,19),rnd(29,49),rnd(76,128)][k]
     if(!k&&sin(X*.042+Z*.038)<-.23)continue
     const shift=rnd(-3,3),a=X+off*dz+shift*dx,b=Z-off*dx+shift*dz
     if(inside(a,b,outline)||inside(a,b,district.bounds)||schools.some(s=>inside(a,b,s.bounds))||nearLink(a,b)||landscapeAt(a,b))continue
     const style=floor(rnd(0,4)),s=rnd(.72,1.55)
     const mat=new T.Matrix4().makeRotationY(rnd(0,TAU)).scale(v(s*rnd(.9,1.3),s,s))
     mat.setPosition(a,-.095,b)
     const tint=new T.Color(rnd(.68,1.08),rnd(.78,1),rnd(.83,1.14))
     if(!groups.has(style))groups.set(style,[])
     groups.get(style).push({x:a,z:b,mat,tint,back:true})
    }
   }
  }
 }
 function create(catalog,meshes){
  if(cityWide){
   windbreak(district.bounds)
   for(const site of schools)if(!site.inTown)windbreak(site.bounds)
  }
  for(const [kind,instances]of groups)catalog.set('jt'+kind,{instances,batches:[]})
  for(let lod=0;lod<3;lod++){
   const {material,depth}=vegetationMaterials(map,breeze,[.45,.317,.208][lod],true)
   for(const [kind,instances] of groups){
    const m=new T.InstancedMesh(crown(kind,lod),material,instances.length)
    if(!lod)m.userData.region="trees"
    m.name='树木 · '+(cityWide?'砀山 ':'嘉泰 ')+kind+' · '+lod
    m.castShadow=m.receiveShadow=lod<2
    m.customDepthMaterial=depth
    m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.count=0;scene.add(m);meshes.push(m);catalog.get('jt'+kind).batches.push(m)
   }
  }
  return groundCover(scene,spots,map,breeze,onLawn)
 }
 return {include,create}
}

// Prune the low planting against the actual walkway ribbons and bridge
// landings, rather than repeatedly testing thousands of stems every frame.
function plantingZones(){
 const blocks=bins(),paths=[],edge=[]
 function forLine(points,width,dest,closed=false,k=0){
  for(let i=closed?0:1;i<points.length;i++){
   const [x,z]=points[(i+points.length-1)%points.length],[u,w]=points[i]
   if(!(jtWeight(x,z)||jtWeight(u,w)))continue
   const dx=u-x,dz=w-z,len=hypot(dx,dz)
   if(len<.015)continue
   dest.push({x,z,dx:dx/len,dz:dz/len,len,width,k,
    l:min(x,u)-width-4,r:max(x,u)+width+4,t:min(z,w)-width-4,b:max(z,w)+width+4})
  }
 }
 for(const [k,line,w]of park.paths)forLine(line,w*.5,paths,false,k)
 for(const line of park.far)forLine(line,.21,edge)
 for(const [ring]of park.lawn){
  // An independent islet has neither a bank path nor guardrails along its rim.
  if(ring.every(([x,z])=>x>120&&x<196&&z>-530&&z< -410))forLine(ring,.18,edge,true)
 }
 for(const [kind,x,z]of park.objects)if(jtWeight(x,z)){
  const width=({bench:1.12,lamp:.29,pergola:5.9,rock:1.86,deck:5.4,pavilion:3.36,fitness:1.9})[kind]||1
  const r=width+2
  blocks.add({x,z,width},x-r,z-r,x+r,z+r)
 }
 for(const lines of [paths,edge]){
  lines.index=bins()
  for(const s of lines)lines.index.add(s,s.l,s.t,s.r,s.b)
 }
 function distance(x,z,list){
  let best=4
  for(const s of list.index.at(x,z)){
   if(x<s.l||x>s.r||z<s.t||z>s.b)continue
   const X=x-s.x,Z=z-s.z,u=max(0,min(s.len,X*s.dx+Z*s.dz))
   const q=X-u*s.dx,w=Z-u*s.dz
   best=min(best,sqrt(q*q+w*w)-s.width)
  }
  return best
 }
 function clear(x,z,r){
  if(distance(x,z,paths)<r||distance(x,z,edge)<r||containsRoad(x,z,r+.32))return false
  for(const p of blocks.at(x,z))if((x-p.x)**2+(z-p.z)**2<(r+p.width)**2)return false
  return true
 }
 return {clear,paths,edge,distance}
}

function understory(kind){
 const R=random(33831+kind),{card,blade,finish}=buffers()
 if(kind===8||kind===9){
  const reed=kind===9
  for(let j=0;j<(reed?34:22);j++){
   const a=j*2.4,r=R(.018,.265),h=R(.56,1.13)*(1-r*1.52)
   blade(polar(a,r,-.009),a+R(-.53,.53),h,R(.011,.028),kind,R(.52,1.21),R(.057,.24))
  }
 }else if(kind===10){
  card(v(0,0,-.5),v(0,0,1),v(1,0,0),v(0,1,0),10,1.25,0,0,1)
 }else{
  for(let j=0;j<15;j++){
   const a=j*2.39996,d=R(.13,.365),h=R(.85,1.05)-.82*d
   const p=polar(a,d*.26,-.016),tip=polar(a,d,h),normal=polar(a,d,1).normalize()
   card(p,tip,polar(a+PI*.5,.62,0),normal,kind,R(.68,1.15),.32,-.022,.17)
  }
 }
 return finish()
}

function contactMaterial(){
 const c=document.createElement('canvas');c.width=c.height=96
 const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48)
 for(const [k,alpha]of [[0,.77],[.17,.57],[.44,.29],[.77,.105],[1,0]])g.addColorStop(k,'rgba(29,22,11,'+alpha+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
 return new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
}

function groundCover(scene,spots,map,breeze,onLawn){
 const R=random(112922),{paths,clear,edge,distance}=plantingZones()
 const grid=new Map()
 function add(kind,x,z,width,height,y=onLawn(x,z)??.008){
  if(!grid.has(kind))grid.set(kind,[])
  const mat=new T.Matrix4().makeRotationY(R(0,TAU)).scale(v(width,height,width*R(.75,1)))
  mat.setPosition(x,y+bridgeHeight(x,z),z)
  const tint=new T.Color(R(.86,1.09),R(.9,1.08),R(.81,1.14)).multiplyScalar(R(.72,1.2))
  grid.get(kind).push({x,z,mat,tint})
 }
 function shadow(x,z,diameter){add(0,x,z,diameter,1,(onLawn(x,z)??.008)+.004)}
 function plant(kind,x,z,size,height){
  const r=size*(kind===7||kind===11?.74:.53)+.062
  const y=onLawn(x,z)
  if(!y||!clear(x,z,r))return
  if(cityWide&&(kind===7||kind===11)&&(!onLawn(x+r,z)||!onLawn(x-r,z)||!onLawn(x,z+r)||!onLawn(x,z-r)))return
  add(kind,x,z,size,height,y)
  if(kind===7||kind===11)shadow(x,z,size*1.49)
 }
 // Small, uneven drifts leave generous gaps for views from the two bridges.
 for(const s of edge){
  const sign=onLawn(s.x+s.dx*s.len/2-s.dz,s.z+s.dz*s.len/2+s.dx)?1:-1
  for(let j=0;j<s.len;j+=R(.19,.55)){
   const X=s.x+s.dx*j,Z=s.z+s.dz*j
   if(jtWeight(X,Z)<R())continue
   const drift=sin(X*.37+Z*.25)+.58*cos(Z*.46-X*.17)
   if(drift<-.55)continue
   for(let k=0;k<3;k++){
    const off=sign*R(.58,1.33),x=X-off*s.dz,z=Z+off*s.dx
    plant(k===1?8:9,x,z,R(.39,.85),R(.34,.79)+drift*.16)
   }
   if(drift>.64&&R()<.61){
    const off=sign*R(1.25,2.63)
    plant(7,X-off*s.dz,Z+off*s.dx,R(.78,1.54),R(.47,1.04))
   }
  }
 }
 for(const {x,z,sx,style}of spots){
  const radius=min(distance(x,z,edge),distance(x,z,paths),sx*1.67)
  if(radius>.18)shadow(x,z,radius*1.89)
  const plan=R(),tint=R()<.265?11:7
  for(let i=0;i<13;i++){
   const a=i*2.4,r=R(.32,1.55),X=x+r*cos(a),Z=z+r*sin(a)
   if(plan>.63&&i<7)plant(tint,X,Z,R(.66,1.26),R(.46,1.09))
   else plant(8,X,Z,R(.24,.73),R(.17,.45))
  }
  for(let i=0;i<(style===4||style===5?10:3);i++){
   const X=x+R(-2.9,2.9),Z=z+R(-2.9,2.9)
   if(onLawn(X,Z)&&clear(X,Z,.74))add(10,X,Z,R(.56,1.23),1,onLawn(X,Z)+.007)
  }
 }
 for(const s of paths){
  if(s.k===3)continue
  for(let j=0;j<s.len;j+=R(.14,.35)){
   const X=s.x+s.dx*j,Z=s.z+s.dz*j
   if(jtWeight(X,Z)<R())continue
   const sign=R()<.5?-1:1,off=sign*(s.width+R(.18,.61))
   const drift=cos(X*.83+Z*.22)+sin(X*.31-Z*.93)
   if(drift>-.81){
    for(let k=0;k<3;k++){
     const span=off*R(.64,1.45),delta=R(-.16,.16)
     plant(8,X-span*s.dz+delta*s.dx,Z+span*s.dx+delta*s.dz,R(.22,.48),R(.07,.16))
    }
   }
   if(R()<.81&&drift>.24){
    const k=sign*(s.width+R(.38,1.84))
    plant(8,X-k*s.dz,Z+k*s.dx,R(.23,.53),R(.089,.19))
   }
   if(drift>-.25&&R()<.4&&j>.62&&s.len-j>.62){
    const k=sign*(s.width-R(.33,1.12))
    add(10,X-k*s.dz,Z+k*s.dx,R(.47,.78),1,[.085,.085,.065,.16,.049][s.k])
   }
  }
 }
 if(cityWide){
  const bush=(k,x,z,w,h,y)=>add(k,x,z,w*R(.91,1.07),h*R(.91,1.11),y)
  for(const [x,z,y,w,h] of gardenBushes)bush(7,x,z,w,h,y)
  for(const [x,z,h,k] of oldGardenBushes){
   for(let i=0;i<6;i++)bush(k,x+.39*cos(i*2.4),z+.39*sin(i*2.4),1.25,h*R(1.1,1.42),.024)
   shadow(x,z,2.12)
  }
  streetBeds(bush);flowers(bush)
 }
 const mats=vegetationMaterials(map,breeze,.33),draw=[]
 for(const [kind,plants]of grid){
  const leaf=kind===10
  const geo=kind?understory(kind):new T.PlaneGeometry().rotateX(-PI/2)
  const tiles=bins()
  for(const o of plants)tiles.add(o,o.x,o.z)
  const m=new T.InstancedMesh(geo,kind?mats.material:contactMaterial(),plants.length)
  m.name=(cityWide?'砀山 · ':'嘉泰 · ')+({0:'树下阴影',7:'灌丛',8:'草簇',9:'芦苇',10:'落叶',11:'红叶灌丛'})[kind]
  m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  m.receiveShadow=!!kind;m.castShadow=kind===7||kind===11
  if(kind)m.customDepthMaterial=mats.depth
  scene.add(m)
  draw.push({m,tiles,range:(leaf?36:kind===8?33:kind===9?56:152)*(jtLite?.55:1)})
 }
 return (x,z,h)=>{
  for(const {m,tiles,range}of draw){
   m.count=0
   if(h<range){
    for(let i=floor((x-range)/32);i<=floor((x+range)/32);i++)
    for(let j=floor((z-range)/32);j<=floor((z+range)/32);j++)
    for(const o of tiles.at(i*32,j*32)){
     if((x-o.x)**2+(z-o.z)**2+h*h>range*range)continue
     m.setMatrixAt(m.count,o.mat);m.setColorAt(m.count,o.tint);m.count++
    }
   }
   m.visible=m.count>0
   if(m.visible)for(const a of [m.instanceMatrix,m.instanceColor]){
    a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
   }
  }
 }
}
