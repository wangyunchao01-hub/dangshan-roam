import {jtPreview,jtLite,cityWide} from './jt-mode.js'
import {pilotTrees} from './jt-vegetation.js'
import {pruned} from './gold.js'


import * as THREE from 'three'

const {PI,cos,sin,max}=Math, TAU=2*PI
const V=(...p)=>new THREE.Vector3(...p)
const polar=(a,r,y)=>V(cos(a)*r,y,sin(a)*r)
function random(seed) {
  return (lo=0,hi=1)=>{
    seed=(Math.imul(1664525,seed)+1013904223)>>>0
    return lo+(hi-lo)*seed/4294967296
  }
}

// Generate twig sprays and bark once. Alpha testing allows every leaf to cast a shadow.
function foliageAtlas(){
  const c=document.createElement('canvas'),size=384
  c.width=size*4; c.height=size*2
  const g=c.getContext('2d'),rnd=random(716245)
  const pick=a=>a[Math.floor(rnd(0,a.length))]
  const ink=(x,y,xx,yy,w,col)=>{
    g.beginPath();g.moveTo(x,y);g.lineTo(xx,yy);g.strokeStyle=col;g.lineWidth=w;g.stroke()
  }
  function leaf(x,y,a,l,w,col) {
    g.save();g.translate(x,y);g.rotate(a)
    g.fillStyle=col
    g.beginPath();g.moveTo(0,0)
    g.quadraticCurveTo(w*.84,-l*.58,0,-l)
    g.quadraticCurveTo(-w*1.07,-l*.44,0,0)
    g.fill()
    g.globalAlpha=.27
    g.fillStyle='#fffaae'
    g.beginPath();g.moveTo(0,0);g.lineTo(0,-l)
    g.quadraticCurveTo(w*.78,-l*.46,0,0);g.fill()
    g.restore()
  }
  function flower(x,y,r) {
    const a=rnd(0,TAU)
    const col=pick(['#fffefa','#fffefa','#fff7f5','#fcf9df','#f2e8ef','#eae9e5'])
    for(let i=0;i<5;i++){
      const t=a+i*TAU/5
      g.fillStyle=col;g.beginPath()
      g.ellipse(x+r*.55*cos(t),y+r*.55*sin(t),r*.61,r*.49,t,0,TAU);g.fill()
    }
    g.fillStyle='#f6bf44';g.beginPath();g.arc(x,y,r*.27,0,TAU);g.fill()
  }
  function spray(type){
    const bloom=type===2, willow=type===3
    const palette=willow?
      ['#658535','#799337','#96aa3e','#a3b64a','#618131','#4f7425']:
      type===1?['#2e622c','#417933','#699a44','#44732a','#6e9434','#58822c','#7f9c4c']:
      ['#54812b','#659138','#699a37','#7f9e3d','#54872a','#90b23b','#9fb947','#608f2f']
    const buds=[]
    for(let i=0;i<13;i++){
      const side=i%2?1:-1
      const x=192+rnd(-9,9),y=361-i*14
      const tx=192+side*rnd(40,145)*(1-.59*(i/12)**4),ty=32+rnd(0,70)+(1-i/12)*121
      const cx=x+side*rnd(12,77),cy=(y+ty)*.5
      ink(192,380,x,y,4.2-i*.18,'#655029')
      ink(x,y,cx,cy,3,'#615427');ink(cx,cy,tx,ty,2,'#797335')
      for(let j=0;j<9;j++){
        const u=(j+.45)/9
        const bx=(1-u)**2*x+2*u*(1-u)*cx+u*u*tx,by=(1-u)**2*y+2*u*(1-u)*cy+u*u*ty
        const angle=side*rnd(-.4,1.45),ll=rnd(15,53)
        const xx=bx+sin(angle)*ll,yy=by-cos(angle)*ll
        ink(bx,by,xx,yy,1.3,'#6f7331')
        for(let k=0;k<5;k++){
          const t=(k+1)/5
          const a=angle+(k%2?-1:1)*rnd(.21,1.52)
          const l=rnd(16,willow?40:32)
          leaf(bx+(xx-bx)*t,by+(yy-by)*t,a,l,l*rnd(.37,.72)*(willow?.5:1),pick(palette))
        }
        if(bloom&&rnd()<.81) buds.push([xx,yy])
      }
    }
    for(const [x,y] of buds) for(let k=0;k<4;k++)
      flower(x+rnd(-14,14),y+rnd(-14,14),rnd(4,9.4))
  }
  function tassel(){
    const colors=['#86a63b','#758d23','#83a329','#a0ba40','#64852f','#9fb947']
    for(let i=0;i<9;i++){
      const b=rnd(30,349),dx=rnd(-31,31),h=rnd(275,366),phase=rnd(0,TAU)
      let px=b,py=373
      for(let j=0;j<30;j++){
        const t=(j+1)/30, x=b+t*dx+13*sin(phase+5*t),y=373-h*t
        ink(px,py,x,y,1.6,'#6c7324')
        const direction=rnd(.14,.88)*(j%2?1:-1)
        leaf(x,y,PI+direction,rnd(12,21),rnd(4,8),pick(colors))
        leaf(x+8*direction,y+3,PI-direction,rnd(9,20),rnd(4,7),pick(colors))
        px=x; py=y
      }
    }
  }
  function bark(){
    g.fillStyle='#655842';g.fillRect(0,0,size,size)
    for(let i=0;i<4100;i++){
      const x=rnd(0,size), y=rnd(-60,size)
      g.globalAlpha=rnd(.1,.49)
      ink(x,y,x+rnd(-8,8),y+rnd(3,73),rnd(.5,6),pick(['#ab9771','#a09b7d','#29231e','#5f5848','#544533']))
    }
    g.globalAlpha=1
  }
  function treePit(){
    g.fillStyle='#4d493d';g.fillRect(0,0,size,size)
    g.translate(192,192)
    for(let i=0;i<48;i++){
      g.rotate(TAU/48)
      ink(0,60,0,168,10,'#211f1c');ink(5,60,5,168,1.9,'#737367')
    }
    for(const r of [60,102,149,174]){
      g.strokeStyle='#736f60';g.lineWidth=6;g.beginPath();g.arc(0,0,r,0,TAU);g.stroke()
    }
  }
  for(let i=0;i<8;i++){
    g.save();g.translate(i%4*size,(i>>2)*size)
    const m=i<5?6:0
    g.beginPath();g.rect(m,m,size-2*m,size-2*m);g.clip()
    if(i<4) spray(i)
    else if(i===4) tassel()
    else if(i===5) bark()
    else if(i===6) treePit()
    else {g.fillStyle='#fff';g.fillRect(0,0,size,size)}
    g.restore()
  }
  // Populate transparent texels so lower mip levels retain colour at distance.
  const pixels=g.getImageData(0,0,c.width,c.height),a=pixels.data
  for(let y=0;y<c.height;y++) for(let x=0;x<c.width;x++){
    const j=(y*c.width+x)*4
    if(a[j+3]>0) continue
    const pear=y<size&&x>=2*size&&x<3*size
    a[j]=pear?202:83;a[j+1]=pear?211:117;a[j+2]=pear?166:47;a[j+3]=13
  }
  g.putImageData(pixels,0,0)
  const tex=new THREE.CanvasTexture(c)
  tex.colorSpace=THREE.SRGBColorSpace
  return tex
}

function treeMesh(species,lod){
  const park=species==='park',willow=species==='willow',bloom=species==='bloom'
  const rnd=random(park?3941:willow?9371:bloom?7717:species==='plane'?4821:3304)
  const positions=[],colors=[],normals=[],uv=[],indices=[],stiffness=[]
  function vertex(p,n,k,id,u,v,wind=0) {
    positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z)
    colors.push(...(typeof k==='number'?[k,k,k]:k))
    uv.push((id%4+.012+.976*u)/4,(1-(id>>2)+.012+.976*v)/2)
    stiffness.push(wind)
  }
  const strip=(a,b,c,d)=>indices.push(a,b,c,a,c,d)
  // Tapered limbs: paired rings share normals, the bark follows the grain.
  function limb(p,q,ra,rb,n=5,k=1,id=5) {
    const axis=q.clone().sub(p).normalize()
    const x=V(0,0,1).cross(axis).normalize(), z=axis.clone().cross(x)
    for(let j=0;j<=n;j++) {
      const a=j*TAU/n, dir=x.clone().multiplyScalar(cos(a)).addScaledVector(z,sin(a))
      const i=positions.length/3
      vertex(p.clone().addScaledVector(dir,ra),dir,k,id,j/n,0)
      vertex(q.clone().addScaledVector(dir,rb),dir,k,id,j/n,1)
      if(j) strip(i-2,i,i+1,i-1)
    }
  }
  if(!park&&lod===0){
    const i=positions.length/3
    vertex(V(0,.028,0),V(0,1,0),.84,6,.5,.5)
    for(let b=0;b<=24;b++){
      const a=TAU*b/24
      vertex(polar(a,.58,.028),V(0,1,0),1,6,.5+.47*cos(a),.5+.47*sin(a))
      if(b) indices.push(i,i+b+1,i+b)
    }
    limb(V(0,-.144,0),V(0,.028,0),.59,.58,24,.11,7)
  }
  const root=V(0,-.196,0),base=V(.029,1.12,.021)
  const knot=V(-.064,park?2.04:willow?2.54:2.98,.04)
  const tip=V(.226,park?4.83:5.94,-.18)
  if(lod===2) limb(root,tip,.17,.039,4)
  else {
    const n=lod?5:10
    limb(root,base,park?.243:.198,.164,n,park?1:[.72,.69,.62],park?5:7)
    limb(base,knot,.165,.139,n)
    limb(knot,tip,.142,.034,lod?4:8)
    if(!park&&!lod) limb(V(.029,1.086,.021),V(.029,1.138,.021),.167,.167,n,[.19,.14,.1],7)
  }

  // Each leafy shoot is a fan rooted at a branch. Cluster normals approximate
  // the surrounding leaf volume, so the canopy stays softly lit from either side.
  function shoot(p,heading,elevation,w,h,slot,value,roll,wind=1){
    const i=positions.length/3
    const dir=polar(heading,cos(elevation),sin(elevation))
    const right=polar(heading+PI*.5,1,0).applyAxisAngle(dir,roll)
    for(const [a,b] of [[-1,0],[1,0],[1,1],[-1,1]]){
      const pt=p.clone().addScaledVector(right,w*.5*a).addScaledVector(dir,h*(b-.033))
      if(!willow&&!park) pt.y=max(pt.y,3.56)
      if(willow&&b){
        // Cut back the road-facing side, leave long tassels on the water side.
        const prune=THREE.MathUtils.clamp((.95-p.x)*.73,0,1)
        pt.y=max(pt.y,1.08+2.48*prune+.27*(.5+.5*cos(heading*7.7)))
      }
      const normal=V(pt.x,pt.y-(park?3.25:4.73),pt.z).normalize().addScaledVector(right,.35*a)
      normal.y+=.57
      vertex(pt,normal.normalize(),value*(b?1:.45),slot,(a+1)*.5,b,wind*(b?1:.11))
    }
    strip(i,i+1,i+2,i+3)
  }
  const slot=()=>bloom?(rnd()<.78?2:1):willow?3:rnd()<.43?1:0
  const arms=willow?9:8,stretch=species==='plane'?1.13:park?1.11:1
  for(let i=0;i<arms;i++) {
    const t=i/(arms-1), a=2.39996*i+rnd(-.28,.28)
    const height=willow?4.8+t*1.66:park?3.33+t*2.77:4.79+t*(species==='plane'?1.74:2.02)
    const rad=(willow?2.72-t**3*1.73:2.08+.437*sin(t*PI)-1.37*t**3)*stretch
    const start=knot.clone().lerp(tip,t*.75)
    const end=polar(a,rad,height+rnd(-.26,.29))
    const bend=start.clone().lerp(end,.56).add(polar(a+.91,.27,rnd(-.26,.28)))
    if(lod===0) {
      const elbow=start.clone().lerp(bend,.51).add(polar(a+1.72,.084,.117))
      const wrist=bend.clone().lerp(end,.61).add(polar(a-1.33,.091,.07))
      limb(start,elbow,.095,.081,6,.87)
      limb(elbow,bend,.083,.066,5,.84)
      limb(bend,wrist,.068,.043,5,.85)
      limb(wrist,end,.043,.023,4,.83)
      if(i<arms-1){
        const fork=bend.clone().add(polar(a+1.58,.485,.421))
        const sprig=fork.clone().add(polar(a+1.32,.42,.25))
        limb(bend,fork,.031,.019,4,.84)
        limb(fork,sprig,.021,.009,4,.76)
        shoot(sprig,a+1.38,.426,1.15,1.26,bloom?2:willow?3:1,.75,.1)
        shoot(fork,a+2.17,.923,1.08,1.14,willow?3:1,.64,-.8)
      }
    } else if(lod===1) limb(start,end,.082,.022,4,.86)
    if(lod===2){
      shoot(bend,a,.83,3.46,2.71,bloom?2:willow?3:0,.9,a*.8,.25)
      shoot(bend,a+.54,1.34,3.38,2.64,bloom?2:willow?3:1,.89,-a,.23)
      if(willow&&i<7) shoot(end,a,-1.38,2.76,3.76,3,.93,.23,.35)
      continue
    }
    for(let j=0;j<5;j++){
      const u=j/4,angle=a+(u-.5)*1.47+rnd(-.13,.13)
      const joint=bend.clone().lerp(end,rnd(.1,.94))
      joint.add(polar(a-1.33,.068,.052))
      const flank=end.clone().lerp(bend,.11+rnd(0,.34)).add(polar(angle+(j%2?1.24:-1.24),rnd(.31,.88),rnd(-.48,.61)))
      if(!lod) limb(joint,flank,.037,.01,4,.86)
      for(let k=0;k<6;k++){
        const yaw=angle+k*2.4+rnd(-.5,.5)
        const tilt=rnd(.1,1.51)-(k%4===1?.37:0)
        const w=rnd(1.26,1.99),h=rnd(.892,1.62)
        const color=slot(),level=rnd(.77,1.27)*(.76+.29*t),roll=rnd(-1.12,1.12)
        if(lod&&k>=2) continue
        const scale=lod?1.25:1
        shoot(flank,yaw,tilt,w*scale,h*scale,color,level,roll)
      }
      if(!willow||t>.9) continue
      const drape=end.clone().lerp(flank,.43).add(polar(angle,.323,.26))
      if(!lod) limb(end,drape,.024,.008,4,.89)
      for(let k=0;k<4;k++){
        const w=rnd(.763,1.35),h=rnd(2.57,4.15)+.43*t
        const yaw=a+rnd(-1.2,1.2),tilt=rnd(-1.52,-1.24),roll=rnd(-1.18,1.18),tint=rnd(.78,1.21)
        if(lod&&k>=2) continue
        shoot(drape,yaw,tilt,w*(lod?1.19:1),h,4,tint,roll,1.86)
      }
    }
  }
  const geo=new THREE.BufferGeometry()
  for(const [name,v,n] of [['position',positions,3],['normal',normals,3],['uv',uv,2],['color',colors,3],['motion',stiffness,1]])
    geo.setAttribute(name,new THREE.Float32BufferAttribute(v,n))
  geo.setIndex(indices)
  return geo
}

export function addTrees(scene,decor){
  const foliage=cityWide?null:foliageAtlas(),time={value:0}
  const rnd=random(58371),catalog=new Map(),meshes=[]
  function breeze(shader){
    shader.uniforms.treeClock=time
    shader.vertexShader='uniform float treeClock; attribute float motion;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 worldTree = ( instanceMatrix * vec4(position,1.) ).xyz;
      float wave=dot(worldTree.xz, vec2(.41,.239)) + 1.77*treeClock;
      float detail=dot(worldTree,vec3(.96,1.41,.45))+2.91*treeClock;
      transformed.xz += motion * vec2(.038*sin(wave)+.015*sin(detail),.031*cos(wave*.67)+.014*cos(detail));
    `)
    shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_begin>',`
      #include <normal_fragment_begin>
      normal *= faceDirection;
    `)
  }
  const pilot=jtPreview?pilotTrees(scene,breeze):null
  for(let [kind,x,z,a=0,sign=1] of decor) {
    if(!['tree','willow','bloom','park'].includes(kind)) continue
    const park=kind==='park'
    if(kind==='bloom'&&rnd()<.36) kind='tree'
    if(kind==='tree'&&rnd()<.455) kind='plane'
    const sy=park?rnd(.74,1.39):rnd(.96,kind==='tree'?1.075:1.126)
    const sx=park?rnd(.79,1.33):rnd(.859,1.084)
    const yaw=kind==='willow'?-a-sign*PI/2+rnd(-.162,.162):rnd(0,TAU)
    const mat=new THREE.Matrix4().makeRotationY(yaw).scale(V(sx,sy,sx))
    mat.setPosition(x,park?0:.13,z)
    const tint=new THREE.Color(rnd(.876,1.094),rnd(.91,1.045),rnd(.9,1.12)).multiplyScalar(rnd(.89,1.097))
    if(pruned(x,z)||pilot?.include(kind,x,z,a,sign))continue
    if(!catalog.has(kind)) catalog.set(kind,{instances:[],batches:[]})
    catalog.get(kind).instances.push({x,z,mat,tint})
  }
  for(let lod=0;lod<3;lod++){
    const alphaTest=[.44,.342,.277][lod]
    const material=new THREE.MeshLambertMaterial({map:foliage,vertexColors:true,alphaTest,side:THREE.DoubleSide})
    const depth=new THREE.MeshDepthMaterial({map:foliage,depthPacking:THREE.RGBADepthPacking,alphaTest,side:THREE.DoubleSide})
    material.onBeforeCompile=depth.onBeforeCompile=breeze
    for(const [kind,{instances,batches}] of catalog){
      const mesh=new THREE.InstancedMesh(treeMesh(kind,lod),material,instances.length)
      mesh.castShadow=lod<2;mesh.receiveShadow=lod<2
      mesh.customDepthMaterial=depth
      mesh.name='树木 · '+kind+' · '+lod
      mesh.frustumCulled=false
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
      mesh.count=0;scene.add(mesh);meshes.push(mesh);batches.push(mesh)
    }
  }
  const ground=pilot?.create(catalog,meshes)
  let px=Infinity,pz=Infinity,ph=Infinity
  function updateTrees(x,z,camHeight,seconds){
    time.value=seconds||0
    if((px-x)**2+(pz-z)**2+(ph-camHeight)**2<16)return
    px=x;pz=z;ph=camHeight
    const aerial=camHeight>74
    ground?.(x,z,camHeight)
    for(const m of meshes)m.count=0
    for(const {instances,batches} of catalog.values()){
      for(const obj of instances){
        const d=(x-obj.x)**2+(z-obj.z)**2+camHeight**2
        if(!aerial&&d>395**2) continue
        if(obj.back&&camHeight>96) continue
        const mesh=batches[obj.back?(d<89**2&&!jtLite?1:2):pilot&&jtLite?(d<25**2?0:d<86**2?1:2):d<78**2?0:d<190**2?1:2]
        mesh.setMatrixAt(mesh.count,obj.mat);mesh.setColorAt(mesh.count,obj.tint)
        mesh.count++
      }
    }
    for(const m of meshes){
      m.visible=m.count>0
      if(!m.visible) continue
      for(const a of [m.instanceMatrix,m.instanceColor]){
        a.clearUpdateRanges();a.addUpdateRange(0,m.count*a.itemSize);a.needsUpdate=true
      }
    }
  }
  updateTrees(0,0,4,0)
  return updateTrees
}
