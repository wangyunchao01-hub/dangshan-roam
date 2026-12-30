import {stalls} from './plaza-parking.js'
import {bridgeHeight} from './arches.js'
import {cityWide,jtLite} from './jt-mode.js'
import {createAuto} from './jt-autos.js'
import * as T from 'three'
import {containsRoad} from './routes.js'
import {inside} from './inside.js'
import data from './data.json' with { type: 'json' }

const {cos,sin,PI,hypot,atan2} = Math
// Surveyed against this scene's road buffers, footprints, street furniture,
// school field, pond and mall forecourt. Distances are metres along the line.
// [road, distance, signed offset, spaces, perpendicular parking]
const bays=[
 [0,85,16.78,2,1],
 [0,255,16.78,3,1],
 [0,363,-16.78,2,1],
 [0,450,15.38,1,0],
 [1,25,-16.78,2,1],
 [1,147,-15.38,1,0],
 [1,225,16.78,2,1],
 [1,395,16.78,3,1],
 [2,51,-14.18,1,0],
 [2,167,14.18,1,0],
 [2,263,15.58,2,1],
 [3,59,15.58,3,1],
 [3,105,14.18,1,0],
 [3,273,-15.58,2,1],
 [4,145,11.18,2,1],
 [5,115,-9.78,1,0],
 [5,209,-11.18,2,1],
 [6,197,-11.18,2,1],
 [6,395,-9.78,1,0],
 [7,295,-11.18,3,1],
 [8,181,-11.18,2,1],
 [9,137,-11.48,1,0],
 [10,241,-11.18,2,1],
 [10,123,-9.78,1,0],
 [11,292,-9.78,2,0],
 [11,251,-11.18,3,1],
 [11,69,-11.18,2,1],
 [14,163,8.13,1,0],
 [15,71,-10.48,2,1],
 [15,315,10.48,2,1],
 [16,81,-9.53,1,1],
 [17,101,-8.13,1,0],
 [19,417,10.48,2,1],
 [19,217,-9.08,1,0],
 [20,199,9.08,1,0],
 [20,387,9.08,1,0],
 [21,79,9.53,2,1],
 [22,243,8.48,1,0],
 [23,323,9.88,2,1],
 // Parking courts seen along the west and south fronts of 梨花里. Keep hotel entry clear.
 [3,219,-15.58,4,1],[3,254,-15.58,5,1],[3,287,-15.58,4,1],
 [7,29,-11.18,5,1],[7,50,-11.18,4,1],[7,79,-11.18,5,1],
 [7,112,-11.18,6,1],[7,137,-11.18,5,1],[7,166,-11.18,5,1]
]
const styles=[
 // length, half width, tyre radius, belt line, roof height, rear and front axles
 [4.56,.906,.319,.90,1.47,-1.36,1.35],
 [4.14,.882,.318,.91,1.55,-1.29,1.26],
 [4.73,.925,.338,1.01,1.9,-1.45,1.39]
]
const paint=[0xf4f1e9,0xe7e8e5,0xeaecea,0x383f47,0xacb6bb,0x526884,0x292e36,0xa53934,0x9cbabc,0xe8e4dc,0x77868b,0xc5c5c1,0x5f716d]

// Vertex colours allow all the tyres, glazing, lights and trim of each model
// to be drawn in one batch. Only the painted shell varies per instance.
function geometry() {
  const p=[],c=[],idx=[],palette=new Map()
  function point(v,color,shade) {
    if(!palette.has(color)) palette.set(color,new T.Color(color))
    const t=palette.get(color)
    p.push(...v);c.push(t.r*shade,t.g*shade,t.b*shade)
  }
  function face(a,b,d,e,color,low=1,high=low) {
    const i=p.length/3
    point(a,color,low); point(b,color,high); point(d,color,high)
    idx.push(i,i+1,i+2)
    if(e) {point(e,color,low);idx.push(i,i+2,i+3)}
  }
  function finish() {
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.setIndex(idx)
    g.computeVertexNormals()
    return g
  }
  return {face,finish}
}

function model(kind) {
  const [len,w,r,h,roof,back,front]=styles[kind], l=len/2
  const van=kind===2, sedan=kind===0
  const body=geometry(),trim=geometry()
  const white=0xffffff,black=0x242830,chrome=0xc4c8c9,red=0xd5222b
  const loop=(y,x0,x1,z,k)=>[
    [x1,y,-z+k],[x1,y,z-k],[x1-.3*k,y,z-.29*k],[x1-k,y,z],
    [x0+k,y,z],[x0+.3*k,y,z-.29*k],[x0,y,z-k],[x0,y,-z+k],
    [x0+.3*k,y,-z+.29*k],[x0+k,y,-z],[x1-k,y,-z],[x1-.3*k,y,-z+.29*k]
  ]
  function loft(geo,lower,upper,color,lo=1,hi=lo) {
    for(let i=0;i<lower.length;i++) {
      const j=(i+1)%lower.length
      geo.face(lower[i],upper[i],upper[j],lower[j],color,lo,hi)
    }
  }
  function lid(geo,ring,color) {
    for(let i=1;i<ring.length-1;i++) geo.face(ring[0],ring[i+1],ring[i],null,color)
  }
  const sill=loop(.185,-l+.12,l-.13,w-.068,.21)
  const lower=loop(.258,-l+.042,l-.047,w-.025,.19)
  const waist=loop(.405,-l,l,w,.167)
  const crease=loop(h-.141,-l+.013,l-.016,w,.176)
  const hood=loop(h,-l+.135,l-.245,w-.064,.23)
  loft(trim,sill,lower,black);lid(trim,sill,black)
  loft(body,lower,waist,white,.62,.88)
  loft(body,waist,crease,white,.86,1)
  loft(body,crease,hood,white,1,.95);lid(body,hood,white)

  const rear0=sedan?-1.713:-l+.19, rear1=sedan?-1.035:rear0+.23
  const front0=van?1.684:1.255, front1=van?.992:.525
  const glass0=loop(h-.012,rear0,front0,w-.073,.108)
  const glass1=loop(roof-.074,rear1,front1,w-.193,.103)
  const dome=loop(roof,rear1+.113,front1-.102,w-.259,.128)
  loft(trim,glass0,glass1,0x485e70,.38,1.18)
  loft(body,glass1,dome,white)
  lid(body,dome,white)
  if(kind===1) {
    const sunroof=loop(roof+.003,rear1+.24,front1-.18,w-.318,.092)
    lid(trim,sunroof,0x364955)
  }
  const head=0xd7edee
  function endFace(side,a,b,y0,y1,c,off=0) {
    const x=(l+off)*side
    trim.face([x,y0,a],[x,y1,a],[x,y1,b],[x,y0,b],c)
  }
  endFace(1,-.493,.493,.355,.631,black,.006)
  for (const y of [.544,.583,.621]) endFace(1,-.48,.48,y,y+.012,chrome,.009)
  endFace(-1,-.69,.69,.265,.33,black,-.019)
  endFace(-1,-.31,.31,.445,.612,0x202630,.006)
  endFace(-1,-.425,.425,h-.227,h-.205,chrome,.001)
  endFace(-1,-.064,.064,h-.205,h-.147,chrome,.004)
  for (const s of [-1,1]) {
    const side=(z,x0,x1,y0,y1,c)=>trim.face([x0,y0,z*s],[x0,y1,z*s],[x1,y1,z*s],[x1,y0,z*s],c)
    const endLights=(a,b,y0,y1,c,f)=>endFace(f,a*s,b*s,y0,y1,c,-.001)
    endLights(.443,.753,h-.283,h-.157,head,1)
    endLights(.36,.748,h-.292,h-.142,red,-1)
    endLights(.42,.642,h-.228,h-.193,0xffd7b4,-1)
    side(w+.002,l-.507,l-.16,h-.265,h-.171,head)
    side(w+.002,-l+.16,-l+.434,h-.267,h-.144,red)
    side(w+.002,-1,1,.281,.306,0x8e969b)
    for(const x of [-.97,.054]) side(w+.004,x,x+.157,h-.19,h-.16,chrome)
    for(const x of [-1.01,-.064,front0-.317]) side(w+.004,x,x+.009,.31,h-.142,0x686f76)
    const pillar=(x0,x1,b0,b1,color,geo=trim)=>{
      const za=s*(w-.069), zb=s*(w-.189)
      geo.face([x0,h,za],[x1,roof-.074,zb],[b1,roof-.074,zb],[b0,h,za],color)
    }
    pillar(rear0+.105,rear1+.101,rear0+(sedan?.435:.266),rear1+.265,white,body)
    pillar(-.134,-.22,-.021,-.106,black)
    pillar(front0-.237,front1-.159,front0-.105,front1-.10,white,body)
    if(van) pillar(-1.15,-1.15,-1.084,-1.084,black)
    side(w-.068,rear0+.125,front0-.117,h-.016,h+.014,chrome)
    const mirrorX=front0-.342
    const mb=loop(h+.014,mirrorX-.09,mirrorX+.088,.115,.045)
    const mt=loop(h+.122,mirrorX-.067,mirrorX+.073,.085,.035)
    for(const p of [...mb,...mt]) p[2]+=s*(w+.023)
    loft(trim,mb,mt,black);lid(body,mt,white)

    // Two layers of rim, dark tyre shoulder and five radial alloy spokes.
    for (const x of [back,front]) {
      const wheel=(radius,z,t)=>[x+radius*cos(t),r+radius*sin(t),s*z]
      const steps=16
      for(let k=0;k<steps;k++) {
        const a=2*PI*k/steps,b=2*PI*(k+1)/steps
        const strip=(r0,z0,r1,z1,c)=>trim.face(wheel(r0,z0,a),wheel(r1,z1,a),wheel(r1,z1,b),wheel(r0,z0,b),c)
        strip(r,w-.197,r,w+.004,0x191c20)
        strip(r,w+.004,r*.846,w+.034,0x262930)
        strip(r*.846,w+.034,r*.606,w+.035,0x23282b)
        strip(r*.606,w+.035,r*.54,w+.036,chrome)
        trim.face(wheel(0,w+.036,0),wheel(r*.54,w+.036,a),wheel(r*.54,w+.036,b),null,0x505963)
        if(k<8) strip(r*1.11,w+.003,r,w+.006,0x292a2d)
      }
      for(let k=0;k<5;k++) {
        const a=2*PI*k/5, edge=(f,t)=>wheel(f*r,w+.038,a+t)
        trim.face(edge(.05,-.73),edge(.572,-.14),edge(.572,.14),edge(.05,.73),chrome)
      }
    }
  }
  return [body.finish(),trim.finish()]
}

function locate(index,distance,offset) {
  const pts=data.roads[index].p
  for (let k=1;k<pts.length;k++) {
    const [x,z]=pts[k-1], dx=pts[k][0]-x,dz=pts[k][1]-z,l=hypot(dx,dz)
    if (distance>l) {distance-=l;continue}
    return [x+(dx*distance-dz*offset)/l,z+(dz*distance+dx*offset)/l,atan2(dz,dx)]
  }
  return null
}

// Test the full rotated bay, not just its centre. A cross street can pass
// between adjacent cars. Reject the whole row and its painted pad together.
// Sample spacing < 0.8 m. The 0.68 m allowance covers its half-diagonal.
function conflicts(pt,width,depth){
 const m=Math.ceil(width/.8),n=Math.ceil(depth/.8)
 for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
  const [x,,z]=pt(width*(i/m-.5),depth*(j/n-.5))
  if(containsRoad(x,z,.68))return true
  if((!i||!j||i===m||j===n)&&(!inside(x,z,data.land)||inside(x,z,data.pond)||inside(x,z,data.mall)||data.bld.some(([,p])=>inside(x,z,p))))return true
 }
 return false
}

function plates(cars) {
  if(typeof document==='undefined') return
  const canvas=document.createElement('canvas')
  canvas.width=1024;canvas.height=cars.length>68?2048:1024
  const ctx=canvas.getContext('2d')
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='bold 41px sans-serif'
  const xyz=[],uv=[],ids=[]
  cars.forEach(([x,z,a,len,,lift=0],i)=>{
    const x0=i%4*256,y0=Math.floor(i/4)*60,ev=i%8===3
    ctx.fillStyle=ev?'#80dfaa':'#164b9e';ctx.fillRect(x0,y0,256,60)
    ctx.fillStyle=ctx.strokeStyle=ev?'#15322d':'#ffffff'
    ctx.strokeRect(x0+4,y0+3,248,54)
    const number=(51273+i*28517)%90000+10000
    ctx.fillText('皖 L · '+number,x0+128,y0+32,226)
    for(const s of [-1,1]) {
      const k=xyz.length/3
      for(const [u,v] of [[0,0],[1,0],[1,1],[0,1]]) {
        const f=s*(len*.5+(cityWide?.006:.017)),r=(.5-u)*.465*s
        xyz.push(x+f*cos(a)-r*sin(a),lift+(cityWide?.435:s===1?.354:.434)+v*.139,z+f*sin(a)+r*cos(a))
        uv.push((x0+u*256)/1024,1-(y0+60*(1-v))/canvas.height)
      }
      ids.push(k,k+1,k+2,k,k+2,k+3)
    }
  })
  const tex=new T.CanvasTexture(canvas)
  tex.colorSpace=T.SRGBColorSpace
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(ids)
  return new T.Mesh(geo,new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
}

export function addParked(scene,detail) {
  const group=new T.Group(), ground=geometry(), rows=[[],[],[]], cars=[]
  group.name='街边停车位'
  let seed=761036
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  for(const [index,d,offset,n,perp] of bays) {
    const center=locate(index,d,offset)
    if(!center)continue
    const [cx,cz,angle]=center
    const pitch=perp?2.94:5.85, depth=perp?5.45:2.64
    const dir=Math.sign(offset)
    const pt=(s,t,h=-.016)=>[cx+s*cos(angle)-t*sin(angle),h,cz+s*sin(angle)+t*cos(angle)]
    function tile(s,t,w,b,y,c){
      ground.face(pt(s-w/2,t+b/2,y),pt(s+w/2,t+b/2,y),pt(s+w/2,t-b/2,y),pt(s-w/2,t-b/2,y),c)
    }
    if(conflicts(pt,n*pitch,depth))continue
    const marked=n>1
    tile(0,0,n*pitch,depth,-.016,0xb0ada4)
    if(marked) {
      for(let j=0;j<=n;j++) tile((j-n/2)*(pitch-.05),0,.09,depth-.1,-.009,0xeeeada)
      tile(0,dir*(depth/2-.074),pitch*n-.1,.087,-.009,0xeeeada)
    }
    for(let j=0;j<n;j++) {
      const t=rand(),kind=t<.48?0:t<.84?1:2
      const [len,w]=styles[kind]
      const along=(j-(n-1)/2)*pitch+(rand()-.5)*.116,across=(rand()-.5)*.122
      const [x,,z]=pt(along,across)
      const flipped=rand()<(perp?.27:.4)
      const a=angle+(perp?-dir*PI*.5:0)+(flipped?PI:0)+(rand()-.5)*.052
      const mat=new T.Matrix4().makeRotationY(-a).setPosition(x,bridgeHeight(x,z)-.015,z)
      const color=paint[Math.floor(rand()*paint.length)]
      rows[kind].push([mat,color])
      cars.push([x,z,a,len,2*(w+.138)])
      // Contact darkening is confined to the paving, even without shadow maps.
      const rect=(r,h)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([u,v])=>{
        const l=u*(len*.5+r-.13),b=v*(w+r-.07)
        return [x+l*cos(a)-b*sin(a),h,z+l*sin(a)+b*cos(a)]
      })
      const outer=rect(.282,-.013),inner=rect(-.033,-.013)
      for(let k=0;k<4;k++){
        const q=(k+1)%4
        ground.face(outer[k],inner[k],inner[q],outer[q],0xb0ada4,1,.26)
      }
      ground.face(...inner,0x55544e)
    }
  }
  // Use the same surveyed stalls for the markings, contact pads, vehicles
  // and collision capsules. No painted overflow on the nearby paths.
  for(const {x,z,a,y,occupied,first} of stalls()){
    const pt=(s,t,h)=>[x+s*cos(a)-t*sin(a),y+h,z+s*sin(a)+t*cos(a)]
    const mark=(s,t,w,d,h,c)=>ground.face(pt(s-w/2,t+d/2,h),pt(s+w/2,t+d/2,h),pt(s+w/2,t-d/2,h),pt(s-w/2,t-d/2,h),c)
    for(const side of first?[-1,1]:[1])mark(1.308*side,0,.1,5.25,.012,0xf8f6df)
    mark(0,-2.55,2.62,.105,.012,0xf8f6df)
    if(!occupied)continue
    const kind=Math.floor(rand()*3),[len,w]=styles[kind]
    const heading=a+PI*(rand()<.76?.5:-.5)
    const matrix=new T.Matrix4().makeRotationY(-heading).setPosition(x,y,z)
    rows[kind].push([matrix,paint[Math.floor(rand()*paint.length)]])
    cars.push([x,z,heading,len,2*(w+.138),y+.015])
    mark(0,0,2*w+.14,len,.01,0x56534b)
  }
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  for(let k=0;k<rows.length;k++) {
    const shapes=model(k)
    const far=[]
    shapes.forEach((mesh,j)=>{
      const batch=new T.InstancedMesh(mesh,mat,rows[k].length)
      rows[k].forEach(([transform,color],i)=>{
        batch.setMatrixAt(i,transform)
        if(!j)batch.setColorAt(i,new T.Color(color))
      })
      batch.castShadow=true;batch.receiveShadow=true
      batch.computeBoundingSphere()
      group.add(batch);far.push(batch)
    })
    if(cityWide&&detail&&rows[k].length)detail.push(parkedLOD(k,group,rows[k],far))
  }
  const pads=new T.Mesh(ground.finish(),mat)
  pads.receiveShadow=true
  const labels=plates(cars)
  if(labels)group.add(labels)
  group.add(pads)
  scene.add(group)
  return cars
}

// The bay outline, heading, paint, contact pad and collision capsule are
// invariant across distance bands. Render nearby shells in material batches.
function parkedLOD(kind,group,rows,far){
 const car=createAuto(kind===2?1:0,0xffffff,1000+kind).group
 const [len,w]=styles[kind],fit=new T.Matrix4().makeScale(len/4.712,kind===1?1.023:1,w/(kind===2?.94:.917))
 const batches=[]
 for(const [i,part]of car.children.entries()){
  if(i===5||i===6||i===7)continue // plates and pad supplied by the bay
  const offsets=Array.from({length:part.isInstancedMesh?part.count:1},(_,j)=>{
   const q=new T.Matrix4()
   if(part.isInstancedMesh)part.getMatrixAt(j,q)
   return q
  })
  const m=new T.InstancedMesh(part.geometry,part.material,rows.length*offsets.length)
  m.name='近景停车 · '+kind+' · '+i
  m.receiveShadow=true;m.castShadow=part.castShadow
  m.frustumCulled=false;m.count=0;group.add(m)
  batches.push({m,offsets,paint:i===0})
 }
 const matrix=new T.Matrix4(),temp=new T.Matrix4(),color=new T.Color()
 let px=Infinity,pz=Infinity,ph=0
 return (x,z,h,dusk)=>{
  batches[0].m.material.reflectivity=.16-.115*dusk
  batches[1].m.material.reflectivity=.106-.082*dusk
  if((px-x)**2+(pz-z)**2+(ph-h)**2<6)return
  px=x;pz=z;ph=h
  for(const {m} of batches)m.count=0
  for(const m of far){m.count=0;m.frustumCulled=false}
  for(const [transform,rgb]of rows){
   const d=(transform.elements[12]-x)**2+(transform.elements[14]-z)**2+h*h
   if(d>360**2&&h<90)continue
   if(d>(jtLite?29:66)**2){
    for(const m of far)m.setMatrixAt(m.count++,transform)
    far[0].setColorAt(far[0].count-1,color.setHex(rgb))
   }else{
    matrix.multiplyMatrices(transform,fit)
    matrix.elements[13]+=.012
    for(const {m,offsets,paint} of batches){
     if(paint)m.setColorAt(m.count,color.setHex(rgb))
     for(const q of offsets)m.setMatrixAt(m.count++,temp.multiplyMatrices(matrix,q))
    }
   }
  }
  for(const m of [...far,...batches.map(b=>b.m)]){
   m.visible=!!m.count;m.instanceMatrix.needsUpdate=true
   if(m.instanceColor)m.instanceColor.needsUpdate=true
  }
 }
}
