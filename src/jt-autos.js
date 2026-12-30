// Traffic in metres. The origin lies on the road midway between the bumpers.
// +X is forward; all rigid details sharing a material become one mesh per car.
import * as T from 'three'
const {PI,sin,cos,sqrt,abs,max,min,pow}=Math
const clamp=t=>max(0,min(1,t)),lerp=(a,b,t)=>a+(b-a)*t
const range=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
const sides=[-1,1],models=[],plates=new Map()
let common
function image(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h
 paint(c.getContext('2d'),w,h)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=2
 return t
}
function shared(){
 const env=image(512,256,g=>{
   const ramp=g.createLinearGradient(0,0,0,256)
   for(const [k,c] of [[0,'#608ab0'],[.36,'#c7dcf1'],[.44,'#fbffff'],[.505,'#e3e9eb'],[.52,'#4a4d51'],[1,'#2c2c30']])ramp.addColorStop(k,c)
   g.fillStyle=ramp;g.fillRect(0,0,512,256)
   for(let i=0;i<64;i++){
    const h=3+18*sin(i*15)**2
    g.fillStyle=i%3?'#273140':'#555d5b';g.fillRect(8*i,128-h,8,h+7)
    g.fillStyle='#b7c2cf';g.fillRect(8*i+2,132-h,1.5,h*.57)
   }
 })
 env.mapping=T.EquirectangularReflectionMapping
 const shiny=(reflectivity,specular,shininess)=>new T.MeshPhongMaterial({
  vertexColors:true,side:T.DoubleSide,envMap:env,reflectivity,specular,shininess,combine:T.MixOperation})
 const shade=image(128,64,g=>{
  const data=g.createImageData(128,64)
  for(let i=0;i<8192;i++){
   const u=(i%128-64)/64,v=((i>>7)-32)/32
   data.data[4*i+3]=211*clamp((1-pow(u**6+v**6,1/6))/.43)
  }
  g.putImageData(data,0,0)
 })
 return {coat:shiny(.19,0x73767d,73),glass:shiny(.42,0x1f2b39,145),
  trim:new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x24272a,shininess:29}),
  wheel:new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x39393b,shininess:28}),
  plane:new T.PlaneGeometry(5.92,2.78).rotateX(-PI/2),
  shadow:new T.MeshBasicMaterial({transparent:true,map:shade,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-1,side:T.DoubleSide}),
  sign:new T.PlaneGeometry(.443,.137)}
}
function lump(){
 const p=[],n=[],idx=[],c=[]
 function add(g,col=0xffffff){
  const off=p.length/3,color=new T.Color(col)
  p.push(...g.attributes.position.array);n.push(...g.attributes.normal.array)
  for(let i=0;i<g.attributes.position.count;i++)c.push(...color.toArray())
  for(const i of g.index.array)idx.push(off+i)
  g.dispose()
 }
 function finish(){
  const g=new T.BufferGeometry()
  for(const [name,values] of [['position',p],['normal',n],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(values,3))
  g.setIndex(idx)
  return g
 }
 function box(x,y,z,w,h,d,color,a=0){add(new T.BoxGeometry(w,h,d).rotateZ(a).translate(x,y,z),color)}
 function tube(pts,r,color){add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),max(3,pts.length-1),r,5,false),color)}
 function sheet(rows,color){
  const g=new T.BufferGeometry(),ids=[],m=rows[0].length
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<m-1;j++){
   const k=i*m+j;ids.push(k,k+1,k+m,k+1,k+m+1,k+m)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(rows.flat(2),3))
  g.setIndex(ids);g.computeVertexNormals();add(g,color)
 }
 return {finish,add,box,tube,sheet}
}
function shape(kind){
 const suv=kind===1,taxi=kind===2,r=suv?.361:.33,h=suv?1.666:1.475,W=suv?.94:.917,L=2.16
 const coat=lump(),glass=lump(),trim=lump(),head=lump(),tail=lump(),wheel=lump()
 const ink=0x14191e,metal=0xc1c5c7,axle=1.39,lip=r+.045,base=suv?.216:.171
 const width=x=>W-.016*cos(x*2.24)-.174*pow(abs(x/L),14)
 const belt=x=>(suv?1.067:.976)-.034*x-.071*pow(abs(x/L),6)
 const bottom=x=>{
   const dx=abs(abs(x)-axle)
   return dx<lip?r+sqrt(lip*lip-dx*dx):base
 }
 const slices=[...range(36,t=>lerp(-L,L,t)),...sides.flatMap(s=>[s*axle-lip-.0001,s*axle+lip+.0001,...range(16,t=>s*axle+(lip-.0001)*cos(PI*t))])].sort((a,b)=>a-b)
 // The same section terminates both bumpers, so their silhouette follows the wings.
 const edge=(x,t)=>{
  const b=bottom(x),a=belt(x),w=width(x)*t
  return [[x,b,.938*w],[x,b,.967*w],[x,lerp(b,a,.15),.971*w],[x,lerp(b,a,.38),.982*w],[x,lerp(b,a,.57),.993*w],[x,lerp(b,a,.66),.99*w],
   [x,a-.129,.994*w],[x,a-.092,w],[x,a-.053,.994*w],[x,a-.017,.962*w],[x,a,.905*w]]
 }
 const hood=(x,t)=>[x,belt(x)+.05*(1-t*t),width(x)*.905*t]
 coat.sheet(slices.map(x=>range(18,t=>hood(x,t*2-1))))
 for(const s of sides){
  coat.sheet(slices.map(x=>edge(x,s)))
  trim.sheet(range(18,t=>{
   const x=lerp(-axle+lip,axle-lip,t),w=width(x)*s
   return [[x,base-.015,.88*w],[x,base-.015,.968*w],[x,base+.065,.994*w]]
  }),ink)
  trim.tube(range(8,t=>{const x=lerp(-.956,.956,t);return [x,base+.064,width(x)*.992*s]}),.009,metal)
  for(const z of sides){
   const arch=slices.filter(x=>abs(x-z*axle)<lip+.0002).map(x=>[x-z*axle,bottom(x)])
   trim.sheet(arch.map(([d,y])=>{
    const x=z*axle+d
    return [[x,y+.005,width(x)*.968*s],[x,y-.006,width(x)*.97*s],[x,y-.006,.58*s],[z*axle,.23,.58*s]]
   }),ink)
   const flare=arch.map(([d,y])=>{
    const x=z*axle+d,v=y<r?0:1
    return [[x,y,width(x)*.965*s],[x,y,width(x)*.997*s],[x+d*.085,y+(y-r)*.085*v,width(x+d*.085)*.991*s]]
   })
   if(suv)trim.sheet(flare,0x282b30)
   else coat.sheet(flare)
  }
  for(const x of [-.88,.079]){
   trim.box(x,belt(x)-.109,s*(width(x)+.004),.159,.029,.025,metal)
  }
  for(const x of [-.998,-.086,.959]){
   trim.tube(range(8,t=>{
    const a=x+(x<-.95?-.19*t*t:.032*t)
    return [a,lerp(x<-.95?.715:base+.068,belt(a)-.044,t),s*(width(a)*(.975+.021*Math.sin(t*1.6))+.004)]
   }),.004,0x36373b)
  }
  trim.tube([[.85,belt(.85),.804*s],[.794,belt(.82)+.06,.961*s]],.032,ink)
  coat.add(new T.SphereGeometry(1,10,6).scale(.1,.065,.132).translate(.775,belt(.82)+.089,.992*s))
  trim.add(new T.SphereGeometry(1,10,6).scale(.036,.054,.103).translate(.707,belt(.82)+.084,.995*s),0x283544)
  // The crease and small handle recess run into the leading rear arch.
  coat.sheet(range(22,u=>{
   const x=lerp(-1.95,1.95,u),y=belt(x)-.126,w=width(x)
   return [[x,y-.04,.991*w*s],[x,y-.008,1.001*w*s],[x,y+.009,.996*w*s]]
  }),0xe3e5e8)
  if(taxi)trim.sheet(range(12,t=>{
   const x=lerp(-.985,.985,t),w=width(x)
   return [[x,.383,s*(w*.988+.005)],[x,.565,s*(w*.996+.004)]]
  }),0xf3eee2)
 }
 // A continuous greenhouse. Each key specifies centre height and roof half-width.
 const first=suv?-2.105:-1.813,last=1.257
 const keys=[[first,belt(first)+.05,.905*width(first)],
  ...(suv?[[-1.97,1.294,.76],[-1.752,1.557,.707],[-1.63,h-.049,.691],[-1.405,h-.018,.683],[-1.136,h-.005,.68]]
   :[[-1.565,1.169,.753],[-1.175,1.363,.689],[-1.05,h-.067,.665],[-.892,h-.032,.646],[-.71,h-.014,.641]]),
  [-.371,h,suv?.685:.639],[-.101,h-.005,suv?.684:.636],[.151,h-.024,suv?.675:.629],
  [.346,h-.057,suv?.662:.621],[.48,h-.112,suv?.655:.62],[.795,lerp(h-.112,belt(last)+.05,.405)+.014,.69],
  [last,belt(last)+.05,width(last)*.905]]
 const crown=([x,y,w],u)=>[x,y-.05*u*u,w*u]
 const wind=(start,end)=>{
  const a=keys.slice(start,end+1)
  glass.sheet(a.map(k=>range(14,t=>crown(k,2*t-1))),0x152333)
  for(const k of [a[0],a.at(-1)])trim.tube(range(10,t=>crown(k,t*1.94-.97)),.013,ink)
 }
 wind(0,3);wind(10,12)
 coat.sheet(keys.slice(3,11).map(k=>range(14,t=>crown(k,2*t-1))))
 for(const s of sides){
  const win=([x,y,w],v)=>[x,lerp(belt(x)-.008,y-.05,v),s*(lerp(width(x)*.905,w,v)+.012*sin(PI*v))]
  const span=(start,end,lo=0,hi=1)=>keys.slice(start,end+1).map(k=>range(4,t=>win(k,lerp(lo,hi,t))))
  coat.sheet(span(0,3));coat.sheet(span(3,12,.919,1))
  glass.sheet(span(3,12,.038,.919),0x101923)
  trim.sheet(span(3,12,0,.038),ink)
  trim.tube(keys.slice(3).map(k=>win(k,.034)),.009,metal)
  trim.tube(keys.slice(3).map(k=>win(k,.91)),.014,ink)
  for(const i of [3,5,7]){
   const k=keys[i],d=i===7?.052:.024
   trim.sheet(range(5,t=>{
    const [x,y,z]=win(k,t*.88+.035)
    return [[x-d,y,z+.008*s],[x+d,y,z+.008*s]]
   }),ink)
  }
  coat.tube(keys.slice(10).map(k=>crown(k,s)),.034)
  trim.tube(keys.slice(0,4).map(k=>crown(k,s)),.019,ink)
 }
 if(taxi){
  trim.box(-.24,h+.016,0,.265,.053,.528,ink)
  head.box(-.24,h+.094,0,.21,.118,.481,0xffd477)
  for(const s of sides){
   for(let i=-3;i<=3;i++)for(const j of [-1,1]){
    trim.box(-.24+s*.107,h+.075+.019*j,i*.046+j*.0115,.004,.022,.023,ink)
   }
  }
 }
 trim.box(0,base+.038,0,4.274,.105,1.246,ink)
 for(const s of sides){
  const x=L*s,b=belt(x),w=width(x),front=s>0
  const end=range(18,u=>{
   const t=2*u-1
   return edge(x,t).map(([a,y,z],i)=>[a+s*.143*(1-t*t),y+.05*(1-t*t)*clamp((i-6)/4),z])
  })
  coat.sheet(end)
  coat.sheet(end.map((row,i)=>[hood(x,i/18-1),row.at(-1)]))
  const face=(z,y,d=0)=>[x+s*(.143*(1-(z/w)**2)+.005+d),y,z]
  const strip=(material,z0,z1,lo,hi,d,col)=>{
   material.sheet(range(14,u=>{
    const z=lerp(z0,z1,u)
    return [face(z,lo(u),d),face(z,hi(u),d)]
   }),col)
  }
  const band=(w,y,h,d,col)=>strip(trim,-w,w,()=>y-h/2,()=>y+h/2,d,col)
  band(.69,base+.051,.112,.005,ink)
  band(.577,base+.112,.014,.009,metal)
  if(front&&suv){
   strip(trim,-.464,.464,u=>base+.112+.108*(2*u-1)**8,u=>b-.079+.026*(2*u-1)**4,.012,ink)
   for(let i=0;i<8;i++){
    band(i===0?.343:.449,base+.148+i*.057,.008,.022,i===7?metal:0x515963)
   }
   trim.add(new T.SphereGeometry(1,12,6).scale(.023,.039,.068).translate(2.334,b-.155,0),metal)
  }else if(front){
   strip(trim,-.565,.565,u=>base+.107+.052*(2*u-1)**8,u=>base+.305-.122*(2*u-1)**6,.012,ink)
   for(let i=0;i<4;i++)band(.475-.043*i,base+.144+i*.039,.011,.022,0x46505a)
   band(.476,b-.144,.072,.012,ink)
   band(.473,b-.11,.01,.022,metal)
   trim.add(new T.SphereGeometry(1,12,6).scale(.017,.032,.055).translate(2.331,b-.132,0),metal)
  }else{
   band(.722,b-.154,.116,.015,ink)
   strip(tail,-.652,.652,()=>b-.134,()=>b-.111,.025)
   band(.534,b-.216,.014,.018,metal)
   trim.add(new T.SphereGeometry(1,12,6).scale(.019,.035,.061).translate(-2.335,b-.145,0),metal)
   for(const k of sides){
    const points=[[.642,b-.052],[.62,b-.31],[.58,base+.21],[.53,base+.183],[.31,base+.176],[0,base+.176]]
    trim.tube(points.map(([z,y])=>face(k*z,y,.003)),.004,0x272c30)
    trim.tube([face(.276*k,.505,.014),face(.378*k,.536,.014),face(.586*k,.559,.014)],.006,0x81888d)
   }
   band(.059,b-.264,.019,.014,metal)
   strip(trim,-.448,-.314,()=>.675,()=>.694,.012,metal)
  }
  const lamp=front?head:tail
  for(const k of sides){
   const row=(t,lo,hi,d)=>{
    if(t<=1){
     const z=k*lerp(.418,w,t),y=b-.176+.041*t
     return [face(z,y+lo,d),face(z,y+hi,d)]
    }
    const xx=x-s*.398*(t-1),y=belt(xx)-.135,zz=k*(width(xx)+.005+d)
    return [[xx,y+lo,zz],[xx,y+hi,zz]]
   }
   trim.sheet(range(12,t=>row(t*2,-.027+.029*t,.085-.037*t,.012)),0x212830)
   lamp.sheet(range(12,t=>row(t*2,.035-.009*t,.07-.031*t,.019)),front?0xe1edff:0xfff6ec)
   lamp.sheet(range(8,t=>row(t*1.33,-.008+.009*t,.022,.019)),front?0xb3c1d4:0xffe6d3)
   if(front){
    strip(trim,k*.539,k*.705,u=>base+.155-.025*u,u=>base+.295+.027*u,.012,ink)
    strip(trim,k*.55,k*.687,u=>base+.206+.013*u,u=>base+.222+.013*u,.021,0x858c93)
   }
   else strip(tail,k*.526,k*.701,()=>base+.124,()=>base+.154,.014)
  }
  trim.box(2.322*s,.505,0,.062,.17,.493,ink)
 }
 // Rounded tyres, recessed discs and paired alloy spokes.
 const ring=(profile,col)=>wheel.sheet(range(28,u=>profile.map(([v,z])=>[r*v*cos(2*PI*u),r*v*sin(2*PI*u),z])),col)
 ring([[.68,-.113],[.87,-.119],[.966,-.105],[1,-.083],[1,.083],[.966,.105],[.87,.119],[.68,.113]],0x202126)
 for(const s of sides){
  ring([[.69,s*.112],[.65,s*.119],[.63,s*.113],[.63,s*.085]],metal)
  ring([[.65,s*.082],[.11,s*.082]],0x36393f)
  ring([[.545,s*.084],[.235,s*.084]],0x5d6065)
  for(let i=0;i<5;i++)for(const e of sides){
   const spoke=(v,a,z)=>[r*v*cos(i*PI*.4+e*a),r*v*sin(i*PI*.4+e*a),s*z]
   wheel.sheet([[spoke(.12,-.06,.108),spoke(.15,.32,.108)],[spoke(.44,.003,.115),spoke(.44,.207,.115)],
    [spoke(.662,.12,.113),spoke(.662,.297,.113)]],metal)
  }
 }
 wheel.add(new T.CylinderGeometry(.058,.058,.231,16).rotateX(PI/2),0x82878d)
 return {coat:coat.finish(),trim:trim.finish(),glass:glass.finish(),head:head.finish(),tail:tail.finish(),wheel:wheel.finish(),axle,r,W}
}
function plate(index){
 const number='皖L·'+(10000+((index*35761+3712)%90000))
 if(!plates.has(number)){
  const map=image(256,80,g=>{
   g.fillStyle='#0b3e99';g.fillRect(0,0,256,80)
   g.fillStyle=g.strokeStyle='#fff';g.lineWidth=2;g.strokeRect(5,5,246,70)
   g.font='bold 51px "PingFang SC",sans-serif';g.textAlign='center';g.fillText(number,128,58,233)
  })
  plates.set(number,new T.MeshLambertMaterial({map}))
 }
 return plates.get(number)
}
export function createAuto(kind=0,color=0xeeeeef,index=0){
 const sharedMat=common??=shared(),car=models[kind]??=shape(kind)
 const group=new T.Group()
 group.name=['轿车','SUV','出租车'][kind]+' · '+index
 const glass=sharedMat.glass.clone(),coat=sharedMat.coat.clone();coat.color.set(kind===2?0x24887c:color)
 const head=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})
 const tail=head.clone()
 function mount(geometry,mat,casts=false){
  const obj=new T.Mesh(geometry,mat)
  obj.castShadow=casts;obj.receiveShadow=true;group.add(obj);return obj
 }
 mount(car.coat,coat,true);mount(car.glass,glass,true);mount(car.trim,sharedMat.trim)
 mount(car.head,head);mount(car.tail,tail)
 for(const s of sides){
  const p=mount(sharedMat.sign,plate(index))
  p.rotation.y=PI*.5*s;p.position.set(2.356*s,.506,0)
 }
 const patch=mount(sharedMat.plane,sharedMat.shadow)
 patch.position.y=.012
 const wheels=new T.InstancedMesh(car.wheel,sharedMat.wheel,4)
 wheels.receiveShadow=true
 group.add(wheels)
 const m=new T.Matrix4()
 // Measure signed displacement from the lane path, including the extra travel
 // of the outer wheels. Fall back to speed only on entry or a path reset.
 const spin=new T.Matrix4(),angles=[0,0,0,0]
 let px=Infinity,pz=Infinity,yaw=0,steer=0
 function assign(color,index){
  group.name=['轿车','SUV','出租车'][kind]+' · '+index
  coat.color.setHex(kind===2?0x24887c:color)
  for(const child of group.children)if(child.geometry===sharedMat.sign)child.material=plate(index)
  px=Infinity;pz=Infinity;steer=0
 }
 function update(speed=0,braking=false,night=0,dt=0){
  const {x,z}=group.position,a=group.rotation.y
  const delta=Math.atan2(sin(a-yaw),cos(a-yaw)),mid=a-delta*.5
  const travel=(x-px)*cos(mid)-(z-pz)*sin(mid)
  const tracked=abs(travel)<max(1,speed*dt*2)&&abs(delta)<.25
  const distance=tracked?travel:speed*dt,turn=tracked?delta:0
  const target=Math.atan(2*car.axle*turn/max(.005,abs(distance)))
  steer+=(max(-.41,min(.41,target))-steer)*(1-Math.exp(-13*dt))
  px=x;pz=z;yaw=a
  let i=0
  for(const s of sides)for(const k of sides){
   const offset=k*(car.W-.133)
   angles[i]=(angles[i]-(distance+turn*offset)/car.r)%(2*PI)
   m.makeRotationY(s>0?steer:0).multiply(spin.makeRotationZ(angles[i])).setPosition(s*car.axle,car.r-.012,offset)
   wheels.setMatrixAt(i++,m)
  }
  wheels.instanceMatrix.needsUpdate=true
  tail.color.setHex(braking?0xff3429:0xb60717).multiplyScalar(braking?1.65:1+.93*night)
  head.color.setHex(0xe7f3ff).multiplyScalar(.83+1.34*night)
  coat.reflectivity=.16-.115*night
  glass.reflectivity=.106-.082*night
 }
 update()
 return {group,update,assign}
}
