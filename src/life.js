import {bridgeHeight} from './arches.js'
import {strideFor} from './jt-gait.js'
import {cityWide,jtPreview,jtWeight} from './jt-mode.js'
import {parkWalkers,parkIdentity} from './jt-people.js'
import district from './district.json' with {type:'json'}
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

import park from './parks.json' with {type:'json'}
import {inside} from './inside.js'

const PI = Math.PI, TAU = PI * 2
const { sin, cos, hypot, max, min, abs, sqrt } = Math
const clamp = (x,a=0,b=1) => max(a,min(x,b))
const smooth = x => (x=clamp(x),x*x*(3-2*x))
const TWO_WAY_THRESHOLD = 11

// Centerlines are sampled only once. Cut each route well before junctions,
// including the end of a side street meeting the edge of the main road.
function buildPaths(roads) {
  const segments=[], lines=[], paths=[]
  for (const road of roads) {
    let line=null
    for (let i=1; i<road.p.length; ++i) {
      const [x,z]=road.p[i-1], [u,v]=road.p[i]
      const length=hypot(u-x,v-z)
      if (length<.01) continue
      const dx=(u-x)/length, dz=(v-z)/length
      if (!line || dx*line.dx+dz*line.dz<.92) {
        line={road,parts:[],length:0}
        lines.push(line)
      }
      const part={x,z,dx,dz,length,road,start:line.length}
      line.parts.push(part)
      line.length+=length
      line.dx=dx; line.dz=dz
      segments.push(part)
    }
  }
  for (const line of lines) {
    // The estate connectors have no continuous dedicated pavements. Retain
    // their mouths in the junction test, but do not spawn people in frontages.
    if (line.length<30 || line.road.kind==='estate'||line.road.kind==='link') continue
    const {road,parts}=line, half=road.w/2
    if (!isFinite(half) || half<2) continue
    const sample = d => {
      d=clamp(d,0,line.length)
      let k=parts.length-1
      while (k>0 && parts[k].start>d) --k
      const p=parts[k]
      return [p.x+(d-p.start)*p.dx,p.z+(d-p.start)*p.dz]
    }
    const nearJunction = (x,z) => {
      for (const s of segments) {
        if (s.road===road) continue
        const ax=x-s.x, az=z-s.z, pad=s.road.w*.5+half+2.1
        const d=clamp(ax*s.dx+az*s.dz,0,s.length)
        const rx=ax-d*s.dx, rz=az-d*s.dz
        if (rx*rx+rz*rz<pad*pad) return true
      }
      return false
    }
    let points=[]
    function finish() {
      if (points.length>=13) paths.push({points,half,road,len:(points.length-1)*2})
      points=[]
    }
    for (let d=4; d<=line.length-4; d+=2) {
      const [x,z]=sample(d)
      if (nearJunction(x,z)||[district.gate,district.gateWest].some(([u,v])=>hypot(x-u,z-v)<12)) { finish(); continue }
      const [x0,z0]=sample(d-4),[x1,z1]=sample(d+4)
      const len=hypot(x1-x0,z1-z0)
      points.push({x,z,dx:(x1-x0)/len,dz:(z1-z0)/len})
    }
    finish()
  }
  return paths
}

// Garden paths are already cleared of trees, fittings, buildings and water
// by parks.py. Follow their centre, never the road-style raised side verge.
// Sample closely so even the right-angled timber turns stay on the deck.
function gardenPaths(){
  const trails=[],cells=new Map()
  const rise=[.08,.08,.06,.157,.044]
  const key=(x,z)=>Math.floor(x/12)*4096+Math.floor(z/12)
  for(const [index,[kind,path,width]] of park.paths.entries()){
    const half=width*.5,y=rise[kind]+index*.000036
    let len=0,last=null
    const marks=[0]
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],[u,v]=path[max(0,i-1)],[r,s]=path[min(i+1,path.length-1)]
      // Reproduce the ribbon joins from parks.js for intersections. At a
      // landing the boards can be nearly 10 cm above the adjoining stone.
      const a=i?Math.atan2(z-v,x-u):Math.atan2(s-z,r-x)
      const b=i+1<path.length?Math.atan2(s-z,r-x):a
      const m=Math.atan2(sin(a)+sin(b),cos(a)+cos(b)),w=half/max(.58,cos(b-m))
      const left=[x-w*sin(m),z+w*cos(m)],right=[x+w*sin(m),z-w*cos(m)]
      if(last){
        len+=hypot(x-u,z-v)
        marks.push(len)
        const ring=[last.left,left,right,last.right]
        const X=ring.map(p=>p[0]),Z=ring.map(p=>p[1]),surface={y,ring}
        for(let ix=Math.floor(min(...X)/12);ix<=Math.floor(max(...X)/12);ix++)
          for(let iz=Math.floor(min(...Z)/12);iz<=Math.floor(max(...Z)/12);iz++){
            const k=ix*4096+iz
            if(!cells.has(k))cells.set(k,[])
            cells.get(k).push(surface)
          }
      }
      last={left,right}
    }
    if(len<25)continue
    const points=[]
    let i=1
    for(let d=0;d<=len;d+=.5){
      while(marks[i]<d)i++
      const [x,z]=path[i-1],[u,v]=path[i],t=(d-marks[i-1])/(marks[i]-marks[i-1])
      points.push({x:x+(u-x)*t,z:z+(v-z)*t})
    }
    for(let j=0;j<points.length;j++){
      const p=points[max(0,j-1)],q=points[min(points.length-1,j+1)]
      const h=hypot(q.x-p.x,q.z-p.z)
      points[j].dx=(q.x-p.x)/h
      points[j].dz=(q.z-p.z)/h
    }
    trails.push({points,half,len:(points.length-1)*.5,kind,y,park:true})
  }
  function height(a){
    let h=a.path.y
    const surfaces=cells.get(key(a.x,a.z))
    if(surfaces)for(const b of surfaces)if(b.y>h&&inside(a.x,a.z,b.ring))h=b.y
    return h+.003
  }
  return {trails,height}
}

// Each rider keeps to the right. A tangent semicircle turns the bike before
// the junction. A walking route stays on one pavement in both directions.
function samplePath(a,travel=a.travel,out=a) {
  const {path,radius,turn,run}=a, {points}=path
  const reverse=travel>=run+turn, sign=reverse?-1:1
  const d=travel-(reverse?run+turn:0)
  const s=a.margin+(reverse?max(0,run-d):min(d,run))
  const cursor=s*(path.park?2:.5)
  const i=min(points.length-2,Math.floor(cursor)),t=cursor-i
  const p=points[i], q=points[i+1]
  const x=p.x+(q.x-p.x)*t, z=p.z+(q.z-p.z)*t
  let fx=p.dx+(q.dx-p.dx)*t, fz=p.dz+(q.dz-p.dz)*t
  const il=1/hypot(fx,fz)
  fx*=il; fz*=il
  const angle=PI*clamp((d-run)/turn), c=cos(angle)*sign, h=sin(angle)*sign
  const offset=a.side+(radius+a.dodge)*c, along=(radius+a.dodge)*h
  out.x=x+fx*along-fz*offset
  out.z=z+fz*along+fx*offset
  out.fx=fx*c+fz*h
  out.fz=fz*c-fx*h
  out.turning=abs(h)
  out.toEnd=run-d
}

// Round the vertices of the offset walkway, including the two semicircular
// returns. A small look-ahead lets the shoulders turn before changing lanes.
const aheadPose={},backPose={}
function walkPath(a,dt){
 const len=2*(a.run+a.turn),prevX=a.x,prevZ=a.z
 samplePath(a)
 const r=a.path.park?.315:.115
 samplePath(a,(a.travel+r)%len,aheadPose)
 samplePath(a,(a.travel-r+len)%len,backPose)
 a.x=.5*a.x+.25*(aheadPose.x+backPose.x)
 a.z=.5*a.z+.25*(aheadPose.z+backPose.z)
 const dx=a.x-prevX,dz=a.z-prevZ,d=hypot(dx,dz)
 if(dt>0&&d<.38)a.jtPhase=(a.jtPhase+d/strideFor(a))%1
 const w=dt>0&&d<.34&&d>.002?.38/dt:0
 const angle=Math.atan2(aheadPose.x-a.x+w*dx,aheadPose.z-a.z+w*dz)
 const delta=angle-(a.jtYaw??angle)
 a.jtYaw=(a.jtYaw??angle)+Math.atan2(sin(delta),cos(delta))*(1-Math.exp(-dt*13))
}

function inhabitants(paths,trails) {
  let seed=0x5834da73
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const pick=colors=>colors[Math.floor(rand()*colors.length)]
  const crowd=[]
  const coats=[0xc84a41,0x5686a7,0xeac66a,0x384f67,0x286e78,0xede7da,0xda8a76,0x6b799b,0x476555,0xf3e4b9,0xa180ad,0xb24932]
  const pants=[0x36455b,0x1c293b,0x3b434c,0x596d86,0x29242b,0x918474,0x475975]
  const frames=[0x2286a6,0xe3a529,0x259285,0xb44338,0xbec6c5,0x3566ae]
  function add(path,side,start,bike=false) {
    const radius=bike?path.half-.95:path.park?min(.36,path.half-.45):.135
    const margin=bike?radius+1.5:path.park?1.8:rand()*2.5+.6
    const turn=bike?radius*PI:.92,run=path.len-margin*2
    const size=bike?.983+rand()*.05:.91+rand()*.16
    const speed=bike?3.4+rand()*1.42:path.park?path.pace:(1.18+rand()*.38)*size
    const a={path,side,run,radius,turn,margin,bike,speed,size,
      travel:start*2*(run+turn),dodge:0,rate:1,phase:rand()*TAU,stride:1.23*size+rand()*.16,
      coat:pick(coats),pants:pick(pants),frame:pick(frames),sole:pick([0xede6da,0xf0eddf,0xc3c0ad]),
      shoe:pick([0x253342,0xebe4d9,0x763d34,0x334759]),hair:pick([0x2e2220,0x201c1e,0x151b23,0x42302e,0x51514d]),
      skin:pick([0xeac0a0,0xd5a17e,0xf0c7a7,0xc58f69,0xe5b28f]),
      pack:rand()<(bike?.26:.4),longSleeve:rand()<.66,cap:!bike&&rand()<.16,bun:rand()<.28,
      gaze:rand()*5}
    samplePath(a)
    crowd.push(a)
  }
  for (const path of paths) {
    const wide=path.half*2>=TWO_WAY_THRESHOLD
    if(!cityWide)for (const dir of [-1,1]) {
      const count=Math.floor(path.len/(wide?57:87)+rand())
      const seedOffset=rand()
      for (let i=0;i<count;i++) {
        const fraction=(i+seedOffset)/count
        add(path,dir*(path.half+2.085+rand()*.03),rand()<.5?fraction*.5:1-fraction*.5)
      }
    }
    if (wide && path.len>78 && !(cityWide&&path.road.kind==='satellite')) {
      const n=max(1,Math.floor(path.len/198+rand()*.65))
      const offset=rand()
      for (let i=0;i<n;i++) add(path,0,(i+offset)/n,true)
    }
  }
  // Multiple short paths across the Wanda forecourt, clear of its planters.
  function forecourt(x,z,a,len,starts){
    const dx=cos(a),dz=sin(a)
    const points=Array.from({length:len/2+1},(_,i)=>({x:x+2*i*dx,z:z+2*i*dz,dx,dz}))
    for(let t of starts)add({points,half:1,len,plaza:true},0,t)
  }
  const a=Math.atan2(-38,42)
  for(let [t,starts] of [[-5,[.32,.82]],[2,[.12,.51,.72]],[6,[.18,.61]]]){
    forecourt(49+t*cos(a)+5*sin(a),47+t*sin(a)-5*cos(a),a-PI/2,32,starts)
  }
  forecourt(49-21*cos(a)+15*sin(a),47-21*sin(a)-15*cos(a),a,42,[.05,.33,.57,.84])
  // Livelier running tracks, sparse strollers on the narrow gravel paths.
  // Even spacing in *both* directions prevents pairs on one trail from
  // bunching on every turn. Stride, appearance and animation phase vary.
  for(const trail of trails){
    const spacing=[52,52,79,63,116][trail.kind]
    const count=max(1,Math.round(trail.len/spacing)),phase=rand()
    trail.pace=(trail.kind<2?1.43:1.09)+rand()*.24
    for(let j=0;j<count;j++)add(trail,0,(j+phase)/count)
  }
  // Add infill only after generating every original walker. Interleave
  // starts on the same lane, keeping the 3D paths and clearances unchanged.
  if(jtPreview){
    const baseline=crowd.filter(a=>a.path.park)
    for(const a of baseline){
      const p=a.path,mid=p.points[Math.floor(p.points.length/2)]
      if(jtWeight(mid.x,mid.z)<.6||p.half<1.2)continue
      const count=max(1,Math.round(p.len/[52,52,79,63,116][p.kind]))
      const fraction=a.travel/(2*(a.run+a.turn))
      const factor=p.kind===2&&p.len>90?3:2
      for(let j=1;j<factor;j++)add(p,0,(fraction+j/(count*factor))%1)
    }
    if(cityWide)for(const [street,y,half,spans] of __CITY_WALKS__){
      const points=[]
      for(const [x,z,dx,dz,n] of spans)for(let i=0;i<n;i++)points.push({x:x+dx*i*.5,z:z+dz*i*.5,dx,dz})
      const len=(points.length-1)*.5
      const trail={points,len,y,half,street,park:true,kind:2,pace:1.095+rand()*.29}
      const estate=street==='小区'
      const spacing=street==='文化街小吃街'?4.75:street==='金悦城夜市'?6.2:estate?103:street==='街道'?48:39
      const count=estate?Math.floor(len/spacing+rand()):max(1,Math.round(len/spacing))
      const phase=rand()
      for(let j=0;j<count;j++)add(trail,0,(phase+j)/count)
    }
    parkIdentity(crowd)
    for(const a of crowd)if(!a.bike)samplePath(a)
  }
  return crowd
}

// Revolved profiles with softened ends keep the shoulders, clothes and limbs
// rounded while sharing a single geometry per type across the whole town.
function profile(rings,n=8) {
  const pos=[],indices=[]
  for (let k=0;k<rings.length;k++) {
    const [y,r]=rings[k]
    for (let j=0;j<n;j++) {
      const a=j*TAU/n
      pos.push(r*cos(a),y,r*sin(a))
      if (!k) continue
      const p=(k-1)*n+j,q=(k-1)*n+((j+1)%n)
      indices.push(p,p+n,q,q,p+n,q+n)
    }
  }
  const g=new THREE.BufferGeometry()
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3))
  g.setIndex(indices); g.computeVertexNormals()
  return g
}

function wheelGeometry() {
  const pieces=[]
  function part(g,color) {
    const c=new THREE.Color(color)
    if (g.index) g=g.toNonIndexed()
    g.deleteAttribute('uv')
    const rgb=new THREE.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
    for (let i=0;i<rgb.count;i++) rgb.setXYZ(i,c.r,c.g,c.b)
    g.setAttribute('color',rgb)
    pieces.push(g)
  }
  part(new THREE.TorusGeometry(.309,.023,6,30),0x202126)
  part(new THREE.TorusGeometry(.279,.01,5,30),0xc1c7c9)
  part(new THREE.CylinderGeometry(.032,.032,.095,8).rotateX(PI/2),0x5a6268)
  for (let i=0;i<7;i++)
    part(new THREE.BoxGeometry(.562,.006,.005).rotateZ(i*PI/7),0xabb0ae)
  part(new THREE.BoxGeometry(.054,.015,.018).translate(.198,0,0),0xf5b546)
  return mergeGeometries(pieces)
}

export function createLife(scene,roads,player) {
  const garden=gardenPaths()
  const actors=inhabitants(buildPaths(roads),garden.trails)
  const batches=[], colors=new Map()
  const people=new THREE.Group()
  people.name='街头行人与骑行者'
  scene.add(people)
  const detailed=jtPreview?parkWalkers(people):null
  const painted=new THREE.MeshLambertMaterial()
  const limit=36, bikeLimit=7
  function batch(geometry,capacity,material=painted) {
    const mesh=new THREE.InstancedMesh(geometry,material,capacity)
    mesh.frustumCulled=false
    mesh.castShadow=mesh.receiveShadow=!material.transparent
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
    mesh.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3)
    mesh.instanceColor.setUsage(THREE.DynamicDrawUsage)
    mesh.count=0
    batches.push(mesh); people.add(mesh)
    return mesh
  }
  const egg=batch(new THREE.SphereGeometry(.5,10,7),limit*20)
  const limb=batch(profile([[-.5,0],[-.46,.36],[-.37,.445],[.35,.50],[.47,.41],[.5,0]]),limit*14)
  const tube=batch(new THREE.CylinderGeometry(.5,.5,1,7),bikeLimit*28+limit*2)
  const box=batch(new THREE.BoxGeometry(),limit*10)
  const top=batch(profile([[-.5,0],[-.48,.48],[-.36,.5],[-.17,.465],[.25,.5],[.39,.47],[.49,.24],[.5,0]],12),limit)
  const wheels=batch(wheelGeometry(),bikeLimit*2,new THREE.MeshLambertMaterial({vertexColors:true}))
  const shadow=batch(new THREE.CircleGeometry(.5,14).rotateX(-PI/2),limit*3,
    new THREE.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}))
  const world=new THREE.Matrix4(),local=new THREE.Matrix4(),matrix=new THREE.Matrix4()
  const p=new THREE.Vector3(),scale=new THREE.Vector3(),q=new THREE.Quaternion()
  const yAxis=new THREE.Vector3(0,1,0), zAxis=new THREE.Vector3(0,0,1)
  function put(mesh,color,x,y,z,w,h,d) {
    const i=mesh.count++
    local.compose(p.set(x,y,z),q,scale.set(w,h,d))
    mesh.setMatrixAt(i,matrix.multiplyMatrices(world,local))
    let rgb=colors.get(color)
    if (!rgb) { rgb=new THREE.Color(color); colors.set(color,rgb) }
    mesh.setColorAt(i,rgb)
  }
  function shape(mesh,color,x,y,z,w,h,d,tilt=0) {
    q.setFromAxisAngle(zAxis,tilt)
    put(mesh,color,x,y,z,w,h,d)
  }
  function bar(mesh,color,x0,y0,z0,x1,y1,z1,w,d=w) {
    const x=x1-x0,y=y1-y0,z=z1-z0,len=hypot(x,y,z)
    if (len<.0001) return
    q.setFromUnitVectors(yAxis,p.set(x/len,y/len,z/len))
    put(mesh,color,(x0+x1)*.5,(y0+y1)*.5,(z0+z1)*.5,w,len,d)
  }

  function bicycle(a,near) {
    const frame=a.frame,steel=0x6d7578,black=0x252733
    for (const dir of [-1,1])
      shape(wheels,0xffffff,dir*.526,.333,0,1,1,1,-a.phase*2)
    // Diamond frame, rear stays, crank, fork, saddle and swept handlebars.
    bar(tube,frame,-.52,.334,0,-.055,.302,0,.031)
    bar(tube,frame,-.52,.334,0,-.214,.823,0,.025)
    bar(tube,frame,-.055,.302,0,-.222,.85,0,.042)
    bar(tube,frame,-.055,.302,0,.386,.737,0,.062)
    bar(tube,frame,-.18,.723,0,.375,.80,0,.037)
    bar(tube,frame,.414,.675,0,.355,.854,0,.05)
    bar(tube,steel,-.214,.82,0,-.25,.943,0,.029)
    shape(egg,black,-.24,.94,0,.235,.069,.181,-.04)
    bar(tube,steel,.356,.847,0,.38,1.084,0,.03)
    if(!cityWide)for (const dir of [-1,1]) {
      bar(tube,frame,.526,.33,dir*.05,.395,.73,dir*.026,.026)
      bar(tube,steel,.383,1.083,0,.327,1.115,dir*.26,.027)
      bar(tube,black,.344,1.11,dir*.18,.325,1.115,dir*.285,.036)
      const x=-.055+dir*.16*cos(a.phase),y=.302-dir*.16*sin(a.phase)
      bar(tube,steel,-.055,.302,dir*.062,x,y,dir*.082,.019)
      shape(box,black,x,y,dir*.132,.081,.024,.104)
    }
    if (near) {
      shape(egg,black,-.055,.302,.061,.178,.178,.029)
      bar(tube,black,-.515,.37,.064,-.054,.386,.064,.012)
      bar(tube,black,-.515,.293,.064,-.054,.213,.064,.012)
      if (a.gaze>2.7) {
        for (const side of [-1,1]) {
          bar(tube,steel,.526,.33,side*.05,.593,.76,side*.117,.014)
          bar(tube,black,.401,.739,side*.108,.624,.756,side*.116,.017)
        }
        shape(box,0x424a50,.572,.833,0,.233,.161,.272)
        shape(box,black,.572,.918,0,.255,.022,.298)
        shape(box,0x2c3135,.572,.931,0,.222,.012,.264)
        shape(egg,0xffeac1,.577,.713,0,.093,.071,.084)
      } else {
        shape(egg,0xffeac1,.45,.776,0,.086,.079,.084)
      }
      shape(box,0xbf3529,-.275,.87,0,.027,.061,.073)
    }
  }

  function draw(a) {
    const {bike,skin,hair,coat,pants,phase}=a
    const near=a.distSq<46*46, details=a.distSq<23*23
    const roadY=bridgeHeight(a.x,a.z)+(bike?.015:a.path.park?garden.height(a):a.path.plaza?.045:.13)
    const k=a.size
    world.set(k*a.fx,0,-k*a.fz,a.x, 0,k,0,roadY, k*a.fz,0,k*a.fx,a.z, 0,0,0,1)
    shape(shadow,0x201a19,0,.006,0,bike?1.72:.73,1,bike?.46:.48)
    if(detailed?.draw(a,roadY,time))return
    if (bike) bicycle(a,near)
    const swing=bike?0:(1-.77*a.turning)*clamp(a.rate*1.6)
    const hipX=bike?-.237:0
    const support=bike?1-smooth(a.rate/.28):0
    const hipY=bike?1.012+.006*sin(phase*2)-.047*support:.901-.032*cos(2*phase-.45)*swing
    const twist=.045*cos(phase)*swing
    const lean=bike?.442:.058+.025*sin(phase*2)*swing
    const shoulderX=hipX+.475*sin(lean), shoulderY=hipY+.475*cos(lean)
    shape(egg,pants,hipX,hipY+.025,0,.235,.219,.305)
    shape(top,coat,(shoulderX+hipX)/2,(shoulderY+hipY)/2+.026,0,.257,.514,.394,-lean)
    if (a.pack) {
      const cx=shoulderX-.165-.21*sin(lean),cy=shoulderY-.186+.125*sin(lean)
      shape(limb,0x343a47,cx,cy,0,.157,.36,.29,-lean)
      if (near) shape(limb,0x464f63,cx-.068,cy-.042,0,.086,.19,.239,-lean)
    }
    const look=.018*sin(a.gaze+time*1.04)
    const hx=shoulderX+(bike?.102:.034),hy=shoulderY+(bike?.178:.209)
    bar(limb,skin,shoulderX,shoulderY,0,hx,hy,look,.105)
    shape(egg,skin,hx,hy,look,.21,.247,.187)
    shape(egg,hair,hx-.022,hy+.049,look,.225,.177,.214,-.13)
    if (bike) {
      shape(egg,a.sole,hx-.015,hy+.094,look,.286,.153,.236,.06)
      shape(egg,0x343a42,hx+.092,hy+.077,look,.139,.024,.18)
    } else if (a.cap) {
      shape(egg,a.frame,hx-.005,hy+.099,look,.228,.103,.218)
      shape(egg,a.frame,hx+.098,hy+.066,look,.167,.023,.16)
    } else if (a.bun) {
      shape(egg,hair,hx-.115,hy+.049,look,.111,.115,.111)
    }
    if (near) {
      shape(egg,hair,hx-.079,hy-.003,look,.107,.129,.183)
      shape(egg,skin,hx+.099,hy-.012,look,.04,.05,.038)
      if (details) for (const s of [-1,1]) {
        shape(egg,0x342828,hx+.095,hy+.01,look+s*.041,.013,.016,.021)
        shape(egg,skin,hx-.005,hy-.014,look+s*.09,.043,.06,.026)
        if (a.pack) bar(tube,0x3c3a43,shoulderX-.07,shoulderY+.029,s*.12,shoulderX+.054,shoulderY-.096,s*.153,.028)
      }
    }
    for (const s of [-1,1]) {
      // Foot planted through stance; a lifted smooth return on the swing.
      // The knee position solves a two-link chain for each ankle target.
      const t=((phase/TAU)+(s===1?0:.5))%1
      const u=clamp((t-.568)/.432)
      const length=.568*a.stride/a.size
      let ax=(t<.568?length*(.5-t/.568):length*(smooth(u)-.5))*swing
      let ay=.087+.127*sin(PI*u)*swing
      let az=s*.093, pitch=swing*(.14*cos(t*TAU)-.51*sin(PI*u*2))
      if (bike) {
        ax=-.113+s*.16*cos(phase); ay=.302-s*.16*sin(phase)+.091
        az=s*.122; pitch=-.067-.14*s*cos(phase)
        if (s===-1 && support>0) {
          ax+=(-.15-ax)*support; ay+=(.088-ay)*support
          az-=.133*support; pitch*=1-support
        }
      }
      const px=hipX+twist*s*.6,py=hipY
      const dx=ax-px,dy=ay-py,len=hypot(dx,dy)
      const bend=sqrt(max(.0009,.437*.437-len*len*.25))/len
      const kx=(px+ax)*.5-dy*bend, ky=(py+ay)*.5+dx*bend,kz=s*(bike?.134:.102)
      bar(limb,pants,px,py+.047,s*.088,kx,ky-.048,kz,.151,.144)
      bar(limb,pants,kx,ky+.044,kz,ax,ay-.009,az,.116,.119)
      shape(egg,a.shoe,ax+.044,ay-.027,az,.257,.110,.108,pitch)
      if (near) shape(egg,a.sole,ax+.044,ay-.057,az,.256,.046,.112,pitch)
      if (near && !bike) shape(shadow,0x211a19,ax+.044,.009,az,.27,1,.134)
      const sx=shoulderX-twist*s, sy=shoulderY-.013, sz=s*.175
      const arm=-s*.40*cos(phase-.16)*swing
      const ex=sx+.29*sin(arm-.145),ey=sy-.285*cos(arm-.145),ez=s*.214
      const wx=bike?.333:ex+.257*sin(arm+.31),wy=bike?1.126:ey-.26*cos(arm+.31),wz=s*.231
      bar(limb,coat,sx,sy+.043,sz,ex,ey-.042,ez,.118)
      bar(limb,a.longSleeve?coat:skin,ex,ey+.026,ez,wx,wy,wz,.092)
      shape(egg,skin,wx,wy-(bike?0:.025),wz,bike?.112:.078,bike?.082:.126,.078)
    }
  }

  let time=0
  const visible=[]
  // Let an earlier pedestrian clear a crossing. For walkers sharing a path,
  // the follower yields to its leader. Counterflow uses separate lanes.
  const parkCrowd=detailed?actors.filter(a=>!a.bike&&(a.path.park||cityWide&&a.path.plaza)&&jtWeight(a.x,a.z)>.18):[]
  let nearCrowd=parkCrowd
  // The player may walk up behind an actor or a teleport may place both
  // on one tile. Block only movement that would make an overlap worse.
  if(detailed&&player)player.pedestrianBlocked=(x,z)=>{
    for(const a of nearCrowd){
      if(Math.abs(a.x-x)>.69||Math.abs(a.z-z)>.69)continue
      const d=(a.x-x)**2+(a.z-z)**2
      if(d<.69**2&&d<(a.x-player.x)**2+(a.z-player.z)**2)return true
    }
    return false
  }
  function giveWay(a){
    for(const b of nearCrowd){
      if(a===b)continue
      const dx=b.x-a.x,dz=b.z-a.z
      if(dx*dx+dz*dz>5.76)continue
      const ahead=dx*a.fx+dz*a.fz
      if(ahead<=0)continue
      if(a.fx*b.fx+a.fz*b.fz>.8){
        if(abs(dx*a.fz-dz*a.fx)<.63&&ahead<1.25)return smooth((ahead-.81)/.44)
        continue
      }
      if(a.path===b.path||a.jtIndex<b.jtIndex)continue
      const vx=a.speed*a.fx-b.speed*b.rate*b.fx,vz=a.speed*a.fz-b.speed*b.rate*b.fz
      const eta=(vx*dx+vz*dz)/(vx*vx+vz*vz+.0001)
      if(eta>0&&eta<.95&&(dx-vx*eta)**2+(dz-vz*eta)**2<.42)return smooth((ahead-.87)/.63)
    }
    return 1
  }
  parkCrowd.forEach((a,i)=>a.jtIndex=i)
  return function update(dt,playerX,playerZ) {
    dt=clamp(dt,0,.15)
    time+=dt
    visible.length=0
    if(cityWide)nearCrowd=parkCrowd.filter(a=>(a.x-playerX)**2+(a.z-playerZ)**2<79**2)
    for (const a of actors) {
      const ux=playerX-a.x, uz=playerZ-a.z
      if(cityWide&&(abs(ux)>165||abs(uz)>165))continue
      const near=ux*ux+uz*uz<20*20
      let target=1, dodge=0
      if (a.bike) {
        target=1-.44*smooth((6-a.toEnd)/6)
        if (near) {
          const ahead=ux*a.fx+uz*a.fz
          const across=uz*a.fx-ux*a.fz
          if (abs(across)<2.8 && ahead>-2 && ahead<15) {
            dodge=.45*smooth((15-ahead)/9)
            target*=.22+.78*smooth((ahead-3)/9)
          }
          if (a.toEnd<6 && a.toEnd>0 && ahead>=-3)
            target*=smooth((hypot(ux,uz)-10)/9)
        }
      } else if (near) {
        const ahead=ux*a.fx+uz*a.fz
        const across=uz*a.fx-ux*a.fz
        if(cityWide&&a.path.street){
          const clearance=player.walk?.77:2.16
          if(ahead>0&&ahead<7&&abs(across)<clearance)target=smooth((ahead-(player.walk?1.14:3.9))/2.2)
        }else if(a.jtIndex!==undefined&&a.path.half>=1.2){
          if(ahead> -4.5&&ahead<5&&abs(across)<1.4){
            const offset=across>.02?-.32:min(.54,a.path.half-.88)
            dodge=offset*smooth((5-ahead)/2.5)*smooth((4.5+ahead)/2.8)
            if(ahead>0&&abs(across)<.78)target=smooth((ahead-1.32)/1.85)
          }
        }else if (ahead>0 && ahead<6 && abs(across)<1.9) target=smooth((ahead-2.9)/2.7)
      }
      if(a.jtIndex!==undefined&&ux*ux+uz*uz<75*75)target=min(target,giveWay(a))
      if(a.jtIndex!==undefined){
        const nextTurn=a.toEnd>=0?a.toEnd:0
        const sinceTurn=a.toEnd>=0?a.run-a.toEnd:0
        target*=.64+.36*smooth(min(nextTurn,sinceTurn)/1.45)
      }
      a.rate+=(target-a.rate)*(1-Math.exp(-5*dt))
      a.dodge+=(dodge-a.dodge)*(1-Math.exp(-4*dt))
      const d=dt*a.speed*a.rate
      a.travel=(a.travel+d)%(2*(a.run+a.turn))
      a.phase=(a.phase+TAU*d/(a.bike?4*PI*.332:a.stride))%TAU
      if(a.jtLocal)walkPath(a,dt)
      else samplePath(a)
      a.distSq=(a.x-playerX)**2+(a.z-playerZ)**2
      if (a.distSq<130*130) visible.push(a)
    }
    for (const b of batches) b.count=0
    detailed?.start(playerX,playerZ,time)
    let n=0,riders=0
    visible.sort((a,b)=>a.distSq-b.distSq)
    for (const a of visible) {
      if (a.bike && ++riders>bikeLimit) continue
      draw(a)
      if (++n===limit) break
    }
    detailed?.finish()
    for (const b of batches) {
      b.visible=b.count>0
      if (!b.visible) continue
      for (const attr of [b.instanceMatrix,b.instanceColor]) {
        attr.clearUpdateRanges()
        attr.addUpdateRange(0,b.count*attr.itemSize)
        attr.needsUpdate=true
      }
    }
  }
}
