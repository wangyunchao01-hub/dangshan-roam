import * as THREE from 'three';

import {jtPreview as pilot} from './jt-mode.js';
import {S9T} from './vehicle.js';
import {wheelGeometry} from './s9t-wheel.js';
// Hand-lofted STELATO S9T shooting brake. Metres, forward -Z, +X right.
// Body sections, glass rails and the four axle centres share one coordinate frame.
const V = (x,y,z) => new THREE.Vector3(x,y,z);
const lerp = THREE.MathUtils.lerp, clamp = THREE.MathUtils.clamp;
const range = (n,fn) => Array.from({length:n+1}, (_,i)=>fn(i/n,i));
const sides = [-1,1], TAU = Math.PI * 2;

function canvasTexture(w,h,draw) {
  const canvas = document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace=THREE.SRGBColorSpace;
  tex.anisotropy=4;
  return tex;
}

// Local sky for the turntable and lightweight devices. In high quality the game swaps in the live city probe.
function skyReflection() {
  const images=[];
  for(let f=0;f<6;f++){
    const c=document.createElement('canvas');
    c.width=c.height=128;
    const ctx=c.getContext('2d'), pixels=ctx.createImageData(128,128);
    for(let i=0;i<128*128;i++){
      const u=(i%128+.5)/64-1, v=((i>>7)+.5)/64-1;
      const d=Math.sqrt(1+u*u+v*v);
      const y=(f===2?1:f===3?-1:-v)/d;
      const a=Math.atan2([1,-1,u,u,u,-u][f],[-u,u,v,-v,1,-1][f]);
      const skyline=.015+.027*Math.sin(a*3)+.015*Math.cos(a*6);
      const sky=clamp(.5+(y-skyline)*4.8,0,1);
      const ground=33+69*Math.max(-y,0)+12*Math.sin(3*a)**4;
      const light=1-.64*Math.sqrt(clamp(y-.1,0,1));
      const highlight=Math.max(0,1-Math.abs(y-.29-.06*Math.sin(a*4))/.05)**2;
      for(let k=0;k<3;k++){
        pixels.data[4*i+k]=lerp(ground+k*4,[208,228,242][k]*light+k*17+30*highlight,sky);
      }
      pixels.data[4*i+3]=255;
    }
    ctx.putImageData(pixels,0,0);
    images.push(c);
  }
  const texture = new THREE.CubeTexture(images);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.needsUpdate=true;
  return texture;
}

// Bake fixed parts together by finish. Moving wheels each get one shared mesh.
function batch() {
  const sheets=new Map();
  function add(geometry,mat,color=0xffffff){
    let b=sheets.get(mat);
    if(!b) {b={p:[],n:[],c:[],i:[]}; sheets.set(mat,b);}
    const offset=b.p.length/3, pos=geometry.attributes.position;
    const c=new THREE.Color(color);
    b.p.push(...pos.array);
    b.n.push(...geometry.attributes.normal.array);
    for(let j=0;j<pos.count;j++) b.c.push(c.r,c.g,c.b);
    const indices=geometry.index?.array;
    if(indices) for(const id of indices) b.i.push(offset+id);
    else for(let j=0;j<pos.count;j++) b.i.push(offset+j);
    geometry.dispose();
  }
  function finish(parent){
    for(const [mat,b] of sheets){
      const g=new THREE.BufferGeometry();
      for(const [name,values] of [['position',b.p],['normal',b.n],['color',b.c]])
        g.setAttribute(name,new THREE.Float32BufferAttribute(values,3));
      g.setIndex(b.i);
      const m=new THREE.Mesh(g,mat);
      m.castShadow=m.receiveShadow=true;
      parent.add(m);
    }
    sheets.clear();
  }
  function skin(rows,mat,color,reverse=false,normalAt=null) {
    const n=rows[0].length, vertices=[],indices=[];
    rows.forEach((row,i)=>row.forEach(({x,y,z},j)=>{
      vertices.push(x,y,z);
      if(i&&j){
        const a=i*n+j,b=a-1,c=a-n,d=c-1;
        if(reverse) indices.push(d,b,c,c,b,a);
        else indices.push(d,c,b,c,a,b);
      }
    }));
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setIndex(indices);
    if(normalAt){
      const normals=rows.flatMap((row,i)=>row.flatMap((p,j)=>normalAt(p,i,j).toArray()));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    }else g.computeVertexNormals();
    add(g,mat,color);
  }
  function shape(g,position,rotation,mat,color){
    if(rotation) g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...rotation)));
    g.translate(...position);
    add(g,mat,color);
  }
  function box(position,size,mat,color,rotation){
    shape(new THREE.BoxGeometry(...size),position,rotation,mat,color);
  }
  function oval(position,size,mat,color,rotation){
    shape(new THREE.SphereGeometry(1,14,8).scale(...size),position,rotation,mat,color);
  }
  function line(points,radius,mat,color,n=points.length+2){
    const path=new THREE.CatmullRomCurve3(points,false,'catmullrom',.38);
    add(new THREE.TubeGeometry(path,n,radius,6,false),mat,color);
  }
  return {box,oval,line,skin,finish};
}

export function createCar(){
 const group=new THREE.Group(),body=new THREE.Group(),env=skyReflection()
 group.name=S9T.name+' · '+S9T.finish+' · '+S9T.trim;body.name='流光银车身'
 group.add(body)
 const shiny=(reflectivity,specular,shininess)=>new THREE.MeshPhongMaterial({
   vertexColors:true,side:THREE.DoubleSide,envMap:env,combine:THREE.MixOperation,reflectivity,specular,shininess})
 const coat=shiny(.33,0x6c7077,82),glass=shiny(.12,0x383d45,117),metal=shiny(.44,0x8794a2,107)
 const panes=shiny(.11,0x434850,135)
 panes.transparent=true;panes.opacity=.797;panes.depthWrite=false
 // Preserve the city cube map. The broad clearcoat lobe below also describes
 // the low, continuous horizon in the baked reflection used on touch devices.
 coat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     #ifdef USE_ENVMAP
       float phi=abs(dot(normal,normalize(vViewPosition)));
       float grazing=pow(1.-phi,3.);
       float height=reflectVec.y;
       float band=exp(-pow(abs((height-.255)/.287),2.));
       float under=exp(-pow(abs((height+.60)/.31),2.));
       float broad=pow(max(worldNormal.y,0.),1.6);
       vec3 light=vec3(1.,1.,.98)*(band*.77+under*.24+broad*.10)+grazing*.37;
       outgoingLight=outgoingLight*(.95-.21*grazing)+light*reflectivity;
     #endif
     #include <opaque_fragment>`)
 }
 panes.onBeforeCompile=shader=>{
   shader.vertexShader='varying vec3 aperture;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n aperture=position;')
   shader.fragmentShader='varying vec3 aperture;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
     #ifdef USE_ENVMAP
       float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
       float h=reflectVec.y;
       float softbox=exp(-pow(abs((h-.75)/.30),2.));
       float sideGlass=smoothstep(-1.27,-.26,aperture.z);
       float belt=1.-smoothstep(.96,1.46,aperture.y);
       outgoingLight=outgoingLight*.38+reflectivity*vec3(.98,1.,1.03)*(.072+grazing*.65+softbox*.30+sideGlass*belt*.195+(1.-sideGlass)*(.43-.27*belt));
       diffuseColor.a=mix(diffuseColor.a,.985,max(grazing,sideGlass*.57));
     #endif
     #include <opaque_fragment>`)
 }
 const canopy=shiny(.32,0x454952,112)
 canopy.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
    #ifdef USE_ENVMAP
      float incidence=abs(dot(normal,normalize(vViewPosition)));
      float edge=pow(1.-incidence,2.);
      float streak=exp(-pow(abs((reflectVec.y-.55)/.27),2.));
      outgoingLight+=vec3(1.,.99,.975)*reflectivity*(.47*edge+.6*streak);
    #endif
    #include <opaque_fragment>`)
 }
 const trim=new THREE.MeshPhongMaterial({vertexColors:true,side:THREE.DoubleSide,shininess:44,specular:0x13151b})
 const glow=()=>new THREE.MeshBasicMaterial({side:THREE.DoubleSide,toneMapped:false})
 const brake=glow(),running=glow(),lamp=glow(),highStop=glow(),stars=glow()
 const silver=0xbcbfc0,tint=0x14171c,black=0x08090b,carbon=0x17191f,cut=0x535659
 const {box,oval,line,skin,finish}=batch()
 const PI=Math.PI,{sin,cos,abs,sqrt,pow,exp}=Math
 const axles=[S9T.frontAxle,S9T.frontAxle+S9T.wheelbase],R=S9T.tyreRadius,A=.401
 const first=-2.103,last=2.217
 const smooth=v=>{v=clamp(v,0,1);return v*v*(3-2*v)}
 const bell=(x,c,w)=>exp(-(((x-c)/w)**2))
 const width=z=>S9T.width/2-.025+.021*bell(z,axles[0],.54)+.025*bell(z,axles[1],.67)-.018*bell(z,-2.26,.27)-.012*bell(z,2.46,.28)
 const top=z=>.999+.016*z-.113*pow(Math.max(0,-z-1.25),1.85)+.035*bell(z,1.65,.66)-.012*bell(z,2.35,.23)
 const sill=z=>.172+.048*smooth((z-1.84)/.51)
 const floor=z=>{
   const d=abs(z-(z<0?axles[0]:axles[1]))
   return d<A?R+sqrt(A*A-d*d):sill(z)
 }
 // Cross sections are indexed by physical height. The wheel cutout trims
 // the same surface as the doors so it cannot draw the shoulder down with it.
 const depth=z=>.183-.023*bell(z,-.09,1.24)+.025*bell(z,1.5,.41)
 const panelWidth=(z,y)=>{
   const h=top(z),d=clamp((h-y)/depth(z),0,1)
   const end=smooth((abs(z)-1.92)/.31)
   const door=smooth((z+1.53)/.83)*(1-smooth((z-.35)/.99))
   const wheel=abs(z-(z<0?axles[0]:axles[1]))
   const arch=Math.hypot(wheel,Math.max(0,y-R))
   const fold=.299+.014*z+.035*bell(z,-.20,.72)
   const roll=.127*(1-sqrt(d*(2-d)))
   const flank=.012*bell(y,.565,.22)+door*(.044*bell(y,.474,.208)+.011*bell(y,fold+.04,.105)-.006*bell(y,fold-.043,.045))
   const bottom=(.051+.033*end)*(1-smooth((y-sill(z))/.133))
   const carve=flank+bottom+.022*end*bell(y,.58,.15)
   return width(z)-roll-carve*smooth((arch-A)/.196)+.004*bell(arch,A+.023,.026)
 }
 const side=(s,z,y,k=0)=>V(s*(panelWidth(z,y)+k),y,z)
 const over=(z,q)=>{
   const ridge=.012*bell(abs(q),.817,.11)*smooth((-z-1.13)/.55)
   return V(q*panelWidth(z,top(z)),top(z)+.032*(1-q*q)+ridge*(1-abs(q)**14),z)
 }
 const normalAt=(s,z,y)=>{
   const dx=(p,q)=>panelWidth(p,Math.min(q,top(p)))
   const step=.0008
   if(y>=top(z)-.00001)return V(s*.072,1,(top(z-step)-top(z+step))/(2*step)).normalize()
   return V(s*2*step,dx(z,y-step)-dx(z,y+step),dx(z-step,y)-dx(z+step,y)).normalize()
 }
 const stations=range(76,t=>lerp(first,last,t))
 for(const z of axles)stations.push(z-A-.0001,z+A+.0001,...range(40,t=>z-(A-.000001)*cos(PI*t)))
 stations.sort((a,b)=>a-b)
 for(const e of sides){
   const start=e<0?first:2.194,stop=e<0?-1.255:last
   skin(range(e<0?24:3,t=>range(40,u=>over(lerp(start,stop,t),2*u-1))),coat,silver)
 }
 const sections=z=>{
    const y=top(z),h=Math.min(y-floor(z),depth(z))
    return [...range(12,t=>y-h*(1-cos(PI*.5*t))),...range(25,t=>lerp(y-h,floor(z),t)).slice(1)]
 }
 for(const s of sides){
   skin(stations.map(z=>sections(z).map(y=>side(s,z,y))),coat,silver,s>0,p=>normalAt(s,p.z,p.y))
   skin(stations.map(z=>[side(s,z,floor(z)),V(s*.697,floor(z),z)]),trim,black)
   for(const z of axles){
    const leg=dir=>range(6,t=>[dir*A,lerp(sill(z+dir*A),R-.001,t),dir,0])
    const lip=[...leg(-1),...range(40,t=>[-A*cos(t*PI),R+A*sin(t*PI),-cos(t*PI),sin(t*PI)]),...leg(1).reverse()]
    skin(lip.map(([d,y])=>[V(s*.694,.144,z+d),V(s*.694,y,z+d)]),trim,black)
    skin(lip.map(([d,y])=>[V(s*.692,y-.014,z+d),side(s,z+d,y-.009,-.016)]),trim,0x111216)
    skin(lip.map(([d,y,dz,dy])=>[side(s,z+d,y-.008,-.023),side(s,z+d,y,-.004),
      side(s,z+d+.006*dz,y+.006*dy,.001),side(s,z+d+.021*dz,y+.021*dy,.0008),
      side(s,z+d+.026*dz,y+.026*dy,-.0015)]),coat,silver,s<0)
   }
   // Flush handle pockets and the continuous, tapered lower door undercut.
   for(const z of [-1.077,.074,1.198]){
     const seam=t=>{
       const y=lerp(top(z)-.0001,.224,t)
       const a=z>1?z-.233*smooth((t-.24)/.51)-.042*t:z-(z<0?.028:.008)*t
       return side(s,a,y,.0007)
     }
     line(range(35,seam),.00178,trim,cut,48)
   }
   for(const z of [-.118,1.003]){
     const y=top(z)-.123
     const path=range(28,t=>side(s,z+.096*cos(TAU*t),y+.01*sin(TAU*t)+.002*cos(TAU*t),.0016))
     line(path,.00115,trim,0x73767a,30)
     line(range(10,t=>side(s,z-.08+.16*t,y+.004,.002)),.002,metal,0x8e9296)
   }
   const stripe=(a,b,y,h,m,c)=>skin(range(26,t=>{
      const z=lerp(a,b,t),u=y(z)
      return [side(s,z,u,.002),side(s,z,u+h,.0025)]
   }),m,c)
   stripe(-1.186,.998,z=>.22+.007*z,.015,trim,0x23272a)
   stripe(-1.186,.998,z=>.236+.007*z,.006,metal,0x949699)
   stripe(1.848,last,z=>.246+.047*(z-1.848),.011,trim,0x25272c)
   line(range(23,t=>over(lerp(first,-1.338,t),s*(.739+t*.089)).add(V(0,.001,0))),.0019,trim,cut)
   // Fender camera nacelle.
   const vent=(u,t,k=0)=>{
    const z=lerp(-1.423+.063*(1-u)**2,-1.20-.009*(1-u),t)
    return side(s,z,.775+.086*u+.012*(1-u)*(2*t-1)**6,.004+k)
   }
   skin(range(9,u=>range(14,t=>vent(u,t))),trim,black)
   line(range(14,t=>vent(1,t,.001)),.003,metal,0x46494d)
   oval(vent(.49,.778,.001).toArray(),[.011,.024,.029],glass,black)
   oval(vent(.49,.778,.01).toArray(),[.003,.009,.009],metal,0x111622)
   if(s<0)line(range(48,t=>{
    const f=a=>Math.sign(a)*pow(abs(a),.57),z=1.706+.119*f(cos(TAU*t))
    return side(s,z,.9+.076*f(sin(TAU*t)),.001)
   }),.0018,trim,cut,52)
 }
 box([0,.158,0],[1.43,.026,4.15],trim,black)
 // The end skins, recessed plate wells and all light elements are sampled
 // from the same parametric patch, including the return onto each quarter.
 const cap=(end,q,y,offset=0)=>{
   const front=end<0,z=front?first:last,h=top(z),a=abs(q)
   const blend=clamp((y-(front?.704:.979))/(h-(front?.704:.979)),0,1)
   const turn=pow(1-blend*blend,front?.79:.62)
   const outer=over(z,q)
   const w=panelWidth(z,y)
   let r
   if(front){
     const scoop=.052*bell(y,.49,.124)*(1-smooth((a-.87)/.12))
     const chin=.039*(1-smooth((y-.16)/.109))+.029*bell(y,.25,.05)*(1-smooth((a-.65)/.18))
     r=.476-scoop-chin-.02*smooth((y-.634)/.14)-.017*bell(y,.583,.028)
   }else{
     const recess=.095*smooth((y-.563)/.119)*(1-smooth((y-.814)/.101))
     const taper=1-smooth((a-.287+.46*(y-.731))/.224)
     const apron=.057*bell(y,.681,.158)+.009*bell(y,.569,.048)
     const deck=.053*smooth((y-.91)/.108)
     const diffuser=.047*(1-smooth((y-.205)/.136))
     r=.36-apron-deck-diffuser-recess*taper
   }
   const c=sqrt(Math.max(0,1-pow(a,front?3.02:3.64)))
   const p=V(w*q,y+(outer.y-h)*blend**2,z+end*r*turn*c)
   p.z+=end*offset*c;p.x+=q*offset*pow(a,3)
   return p
 }
 const row=(fn,n=48)=>range(n,t=>fn(t*2-1))
 const rounded=(fn,n=60)=>row(t=>fn(sin(t*PI*.5)),n)
 for(const e of sides){
   const z=e<0?first:last,h=top(z)
   const hs=range(62,t=>lerp(h,sill(z),t**1.24))
   const qs=rounded(q=>q,72)
   const normal=(_,i,j)=>{
     const q=qs[j],y=hs[i],d=.0005
     if(i===0)return V(q*.069,1,e*(e<0?.182:.024)).normalize()
     if(j===0||j===72)return normalAt(Math.sign(q),z,y)
     const right=cap(e,q+d,y).sub(cap(e,q-d,y))
     const up=cap(e,q,Math.min(h,y+d)).sub(cap(e,q,y-d))
     return right.cross(up).normalize().multiplyScalar(e)
   }
   skin(hs.map(y=>qs.map(q=>cap(e,q,y))),coat,silver,e>0,normal)
   skin([rounded(q=>cap(e,q,sill(z)),72),rounded(q=>V(panelWidth(z,sill(z))*q,sill(z),z),72)],trim,black,e<0)
 }
 // Windshield, side daylight openings and panoramic roof share four rails.
 // Use eased progression in height to make the roof tangent at each end.
 const zA=-1.277,zD=2.183
 function corner(s,e,t){
   const f=e<0,z=f?lerp(zA,-.27,t):lerp(zD,1.628,t)
   const h=top(f?zA:zD)
   const x=lerp(panelWidth(f?zA:zD,h),f?.731:.713,t)
   const y=lerp(h,f?1.392:1.39,t)+(f?.07:.052)*sin(PI*t)
   return V(s*(x+.016*sin(PI*t)),y,z)
 }
 const windowAt=(s,t,u)=>{
   const p=corner(s,-1,t).lerp(corner(s,1,t),u)
   const z=lerp(zA,zD,u)
   const base=lerp(panelWidth(zA,top(zA)),panelWidth(zD,top(zD)),u)
   p.x+=s*((panelWidth(z,top(z))-base)*(1-t)+.023*t*sin(PI*u))
   p.y+=(top(z)-lerp(top(zA),top(zD),u))*(1-t)+.039*t*sin(PI*u)
   return p
 }
 const pane=(e,t,q)=>{
   const p=corner(1,e,t);p.x*=q
   p.z+=e*(1-q*q)*lerp(e<0?.176:.132,.072,t)
   p.y+=(1-q*q)*lerp(e<0?.037:.063,.059,t)
   return p
 }
 const roof=(t,q)=>{
   const p=windowAt(1,1,t)
   p.x*=q;p.y+=.059*(1-q*q);p.z+=.072*(2*t-1)*(1-q*q)
   return p
 }
 const sideEnd=t=>.924-.064*t-.059*t**3-.095*t**9
 const sideStart=t=>.015+.009*t+.065*t**6
 const sidePane=(s,t,u)=>windowAt(s,t,lerp(sideStart(t),sideEnd(t),u))
 const endWidth=(e,t)=>e<0?.943+.014*t-.012*t**9:.799+.078*t-.047*(1-t)**18-.03*t**9
 const roofWidth=t=>.873-.068*t**14+.072*(1-t)**10
 skin(range(34,t=>row(q=>roof(t,q*roofWidth(t)),30)),canopy,0x1a1d21,true)
 for(const s of sides){
   skin(range(28,t=>range(4,u=>roof(t,s*lerp(roofWidth(t),1,u)))),coat,silver,s>0)
   skin(range(22,t=>row(q=>pane(s,t,q*endWidth(s,t)),32)),s>0?glass:panes,s>0?0x121418:tint,s<0)
   for(const e of sides){
     skin(range(24,t=>range(8,u=>pane(e,t,s*lerp(endWidth(e,t),1,u)))),coat,silver,e*s<0,
           e>0?(_,i,j)=>V(s*(.152+.488*(j/8)**2),.84-.37*(j/8)**3,.52-.09*j/8).normalize():null)
     line(range(26,t=>pane(e,t,s*endWidth(e,t))),e<0?.005:.004,trim,black)
   }
   // Body-colour A/D pillars run uninterrupted into the cant rails.
   skin(range(28,t=>range(5,u=>windowAt(s,t,u*sideStart(t)))),coat,silver)
   skin(range(28,t=>range(12,u=>windowAt(s,t,lerp(sideEnd(t),1,u)))),coat,silver,false,
        (_,i,j)=>V(s*(1-.36*(j/12)**4),.4+.12*i/28,.43*(j/12)**4).normalize().multiplyScalar(-s))
   skin(range(24,t=>range(36,u=>sidePane(s,t,u))),panes,0x090c0e,s>0)
   for(const t of [0,1]){
     line(range(36,u=>sidePane(s,t,u)),t?.007:.006,trim,black)
     line(range(36,u=>sidePane(s,t,u).add(V(s*.0005,t?.009:-.008,0))),.0023,metal,0x696e71)
     line(row(q=>pane(s,t,q*endWidth(s,t))),.006,trim,black)
   }
   for(const u of [0,1])line(range(30,t=>sidePane(s,t,u)),.006,trim,black)
   // Recessed dark pillars behind the bonded side panes. A hairline joint
   // on the outside keeps the glazing continuous when seen from a distance.
   for(const z of [.074,1.206]){
     const seam=(t,k=0)=>{
       const a=corner(s,-1,t).z,b=corner(s,1,t).z
       return windowAt(s,t,(z+k+(z>1?-.061:.07)*t-a)/(b-a))
     }
     skin(range(18,t=>[-.055,.055].map(k=>seam(t,k).add(V(-s*.018,0,0)))),trim,black)
     line(range(20,t=>seam(t).add(V(s*.001,0,0))),.0019,trim,0x383a3c)
   }
   // Join the cabin floor to the shoulders and seal the glass to the boot.
   skin(range(40,t=>[windowAt(s,0,t),windowAt(s,0,t).add(V(-s*.009,-.027,0))]),coat,silver)
   if(s<0)skin([row(q=>pane(s,0,q)),row(q=>pane(s,0,q).add(V(0,-.022,.024)))],trim,black)
   else skin([row(q=>pane(1,0,q)),row(q=>pane(1,0,q).add(V(0,-.058,.041*(1-q*q))))],coat,silver)
   line(range(30,t=>roof(t,s*roofWidth(t))),.0035,trim,carbon)
   // Door-mounted teardrop mirror, repeater and inset glass.
   line([V(.858*s,.97,-.875),V(.946*s,1.002,-.83),V(1.034*s,1.047,-.804)],.019,trim,carbon)
   const mirror=(t,q)=>V(s*(1.031+q*.115),1.063+.057*sin(t)*sqrt(1-.86*q*q)+.009*q,-.823-.075*cos(t)*sqrt(1-.89*q*q)+.012*q)
   skin(range(14,u=>row(q=>mirror(lerp(-.21,2.54,u),q),20)),coat,silver)
   for(const q of sides)skin(range(10,t=>[mirror(lerp(-.21,2.54,t),q),mirror(.0,q*.92).add(V(0,0,.022))]),coat,silver)
   oval([s*1.032,1.048,-.812],[.113,.038,.066],trim,black,[0,s*.14,.08*s])
   oval([s*1.032,1.058,-.762],[.102,.04,.018],metal,0x34404a,[0,s*.14,.08*s])
   line(range(16,t=>mirror(-.185,lerp(-.54,.952,t))),.0037,metal,0x83888c)
 }
 // Interior in shadow under the belt. Do not cap it above the side glass.
 skin([row(q=>V(q*.855,.88,-1.29),8),row(q=>V(q*.855,.897,2.212),8)],trim,0x141416)
 for(const s of sides)for(const [z,y] of [[-.035,1.209],[1.02,1.201]]){
    const x=s*.395
    oval([x,y-.235,z],[.258,.172,.109],trim,0x3d3836,[-.17,0,0])
    for(const q of sides)box([x+q*.064,y-.098,z+.034],[.012,.109,.012],metal,0x61686c)
    oval([x,y,z+.042],[.141,.091,.078],trim,0x393735,[-.16,0,0])
 }
 oval([0,1.12,1.077],[.283,.097,.091],trim,0x2c2b2a)
 line(range(40,t=>V(-.395+.178*cos(TAU*t),1.025+.146*sin(TAU*t),-.535-.055*sin(TAU*t))),.016,trim,carbon)
 box([0,1.306,-.599],[.24,.06,.043],trim,black)
 box([0,1.334,-.577],[.022,.05,.03],trim,black)
 for(const s of sides){
   skin(range(40,t=>[windowAt(s,0,t).add(V(-s*.006,-.008,0)),V(s*.812,.85,lerp(zA,zD,t))]),trim,0x17171a)
 }
 oval([0,.923,-1.01],[.84,.091,.366],trim,0x19191c)
 box([0,1.024,-.807],[.423,.112,.02],trim,black,[-.14,0,0])
 // Low, faired lidar pod with a silver cap and a recessed optical face.
 oval([0,1.425,-.385],[.15,.044,.142],trim,black)
 oval([0,1.457,-.379],[.147,.03,.141],coat,silver)
 box([0,1.436,-.512],[.18,.035,.019],glass,0x0b1116,[-.26,0,0])
 box([0,1.436,-.523],[.118,.014,.005],glass,0x202430,[-.26,0,0])
 const wing=(q,u,h)=>V(q*(.713-.018*u),1.449-.059*q*q-.024*u+h,1.70+.312*u-.072*q*q)
 skin([[0,-.027],[0,.005],[.63,.007],[.985,.001],[1,-.009],[1,-.022],[.92,-.03],[0,-.042],[0,-.027]].map(([u,h])=>row(q=>wing(q,u,h),32)),coat,silver)
 line(row(q=>wing(q*.447,1,-.017),24),.006,highStop)
 for(const s of sides){
   skin(range(10,u=>[wing(s*.985,u,.004),wing(s,u,-.008),wing(s,u,-.031),wing(s*.95,u,-.034)]),coat,silver)
   skin(range(15,t=>[corner(s,1,1-.593*t),wing(s,t,-.024)]),coat,silver,false,
        ()=>V(s*.64,.51,.4).normalize().multiplyScalar(s))
 }
 for(let j=0;j<8;j++){
   const t=.09+.084*j
   line(row(q=>pane(1,t,q*endWidth(1,t)).add(V(0,.0005,.001)),32),.00047,trim,0x342e29)
 }
 // Swept projector housings. Continue the light guides round the ends
 // along the shell instead of using planar billboards.
 const strip=(e,qMax,y0,y1,off,m,c,steps=3)=>skin(range(steps,v=>row(q=>{
   const at=y=>typeof y==='function'?y(q):y
   return cap(e,q*qMax,lerp(at(y0),at(y1),v),off)
 },64)),m,c)
 strip(-1,.49,.587,.633,.004,trim,0x222326)
 strip(-1,.49,.596,.608,.007,metal,0x62696e)
 strip(-1,.49,.611,.621,.009,lamp)
 const intakeTop=q=>.31-.102*abs(q)**8
 strip(-1,.757,.188,intakeTop,.005,trim,black,8)
 for(const y of [.211,.246,.281]){
   const q=.757*pow((.31-y)/.103,1/8)
   strip(-1,q,y-.007,y+.006,.01,trim,0x434448)
   strip(-1,q,y+.004,y+.009,.013,metal,0x67696c)
 }
 strip(-1,.999,.187,.196,.008,trim,0x17181a)
 box([0,.243,-2.562],[.185,.088,.028],trim,black)
 box([0,.243,-2.578],[.17,.073,.006],glass,0x14171b)
 for(const s of sides){
   const lampY=t=>.63+.139*smooth(t*.91+.125)-.026*t**16
   const head=(t,u,k=0)=>{
     const q=.404+.563*t-.019*(1-u)*t**6
     const y=lerp(.594-.015*sin(PI*t)+.013*t,lampY(t),u)
     return cap(-1,s*q,y,.009+k)
   }
   skin(range(10,u=>range(36,t=>head(t,u))),trim,0x111318)
   skin(range(6,u=>range(36,t=>head(t,.17+.75*u,.002))),glass,0x101215)
   line(range(36,t=>head(t,1,.002)),.004,trim,black)
   for(const t of [.399,.651,.858]){
    const a=head(t-.026,.6),b=head(t+.026,.6)
    const angle=-Math.atan2(b.z-a.z,(b.x-a.x)*s)*s
    const shape=(h,w,d,r,m,c)=>oval(head(t,.57,h).toArray(),[w,d,r],m,c,[0,angle,0])
    shape(.003,.049,.028,.009,metal,0x252a2d)
    shape(.007,.036,.024,.01,trim,black)
    shape(.012,.028,.02,.009,metal,0x495157)
    shape(.017,.016,.011,.006,lamp)
    line(range(8,v=>head(t+.062*(v-.5),.823+.017*sin(v*PI),.008)),.0016,metal,0x676e79)
   }
   skin([0,1].map(u=>range(38,t=>{
     const y=.609+.016*t*t-.007*sin(PI*t)+u*(.012+.004*t)
     return cap(-1,s*(.40+.55*t),y,.017)
   })),lamp)
   skin(range(6,u=>range(36,t=>cap(-1,s*(.414+.535*t),.593-.015*sin(PI*t)+.013*t-u*(.007+.044*smooth(t*1.8)),.006))),trim,0x242529)
   line(range(25,t=>cap(-1,s*(.432+.507*t),.576-.029*sin(PI*t*.78),.009)),.0034,metal,0x787b7e)
   const edge=new THREE.CatmullRomCurve3([[.943,.592],[.952,.526],[.937,.433],[.912,.386],[.853,.344],[.781,.327]].map(([q,y])=>V(q,y,0)))
   skin(range(28,t=>{
     const p=edge.getPoint(t)
     return [cap(-1,s*p.x,p.y,.006),cap(-1,s*(p.x+.012*(1-t)**1.6),p.y+.003,.006)]
   }),trim,carbon)
   line(range(18,t=>cap(-1,s*t*.624,.751+.02*t**3,.004)),.00145,trim,cut)
   line(range(32,t=>{
     const y=lerp(.771,top(first),1-(1-t)**2)
     const x=lerp(.624*panelWidth(first,.771),.739*panelWidth(first,top(first)),t)
     return cap(-1,s*x/panelWidth(first,y),y,.002).add(V(0,.001,0))
   }),.0015,trim,cut,40)
   line([cap(-1,0,.731,.007),cap(-1,s*.022,.695,.007),cap(-1,0,.659,.007)],.0045,metal,0x383a3c)
   line([cap(-1,0,.716,.009),cap(-1,0,.673,.009)],.003,metal,0x484e52)
 }
 // Smoked, side-wrapped rear light bar. Separate brake and rear running
 // circuits also illuminate the end pieces from the same cross section.
 const lower=q=>.937-.073*smooth((abs(q)-.383)/.213)+.014*abs(q)**6
 const upper=q=>1.008-.019*abs(q)**6
 for(const s of sides){
   const lens=(t,u,k=0)=>{
     const q=sin(Math.min(t,1)*PI*.5)
     const y=lerp(lower(q),upper(q),u)
     if(t<1)return cap(1,s*q,y,.005+k)
     const f=(t-1)/.228
     return side(s,last-f*(.126+.052*u),y+.052*f**3*(1-u)-.009*f*u,.005+k)
   }
   const band=(v0,v1,k,m,c,n=3)=>skin(range(n,u=>range(62,t=>lens(t*1.228,lerp(v0,v1,u),k))),m,c)
   band(0,1,0,trim,0x180e12,8)
   band(.057,.93,.002,trim,0x30191e,6)
   band(.135,.185,.003,running)
   band(.665,.782,.004,brake)
   band(.835,.863,.004,running)
   for(let i=0;i<52;i++){
     const t=.325+i*.0137
     const v=.394+.072*sin(i*.45)
     skin([[lens(t,v-.026,.004),lens(t+.0017,v,.004)],[lens(t-.0017,v,.004),lens(t,v+.026,.004)]],stars)
   }
   const joint=new THREE.CatmullRomCurve3([[.789,.994],[.781,.823],[.765,.701],[.737,.643],[.685,.612],[.478,.596],[0,.596]].map(([q,y])=>V(q,y,0)),false,'catmullrom',.45)
   line(range(55,t=>{const p=joint.getPoint(t);return cap(1,s*p.x,p.y,.003)}),.00195,trim,cut,64)
   line(range(8,t=>cap(1,s*.789,lerp(.874,.991,t),.012)),.0021,trim,black)
   skin(range(6,u=>range(24,t=>cap(1,s*(.579+.242*t),.284+(.013+.016*sin(PI*t)**.35)*(u-.5),.012))),running)
   line(range(13,t=>cap(1,s*(.947+.053*sin(PI*.5*t)),.269,.004)),.005,trim,0x222326)
 }
 strip(1,.905,.219,q=>.336-.025*q**4-.079*q**20,.005,trim,0x191a1c,10)
 strip(1,.812,.242,.257,.007,trim,black)
 for(let i=-2;i<=2;i++)oval(cap(1,i*.342,.432,.002).toArray(),[.007,.007,.004],trim,0x9da0a1)
 // A dark backing inside both mounting pockets, flush with the trimmed plate.
 box([0,.391,-2.532],[.456,.132,.044],trim,carbon)
 box([0,.735,2.437],[.45,.129,.028],trim,carbon)
 const shelf=cap(1,0,.837,.004).z
 box([0,.836,shelf],[.449,.015,.019],trim,black)
 for(const s of sides)box([s*.164,.832,shelf+.009],[.059,.005,.01],lamp)
 oval([0,.83,shelf+.008],[.014,.011,.01],glass,black)
 finish(body)
 for(const [i,m]of [coat,trim,metal,glass,canopy,panes].entries()){
  const mesh=body.children.find(v=>v.material===m)
  if(mesh)mesh.userData.coachwork=i
 }
 // Curved text panels follow the hatch. The street plate is fictional.
 function marking(text,x,y,w,h){
  const tex=canvasTexture(1024,128,(c,W,H)=>{
   const a=Array.from(text),dx=W/a.length
   c.fillStyle='#13161b';c.textAlign='center';c.textBaseline='middle'
   c.font='bold 112px "PingFang SC","Microsoft YaHei",Arial,sans-serif'
   for(const [i,l]of a.entries())c.fillText(l,dx*(i+.5),68,dx*.93)
  })
  const m=new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide})
  const g=new THREE.PlaneGeometry(w,h,32,3),v=g.attributes.position
  for(let i=0;i<v.count;i++){
    const u=x+v.getX(i),a=y+v.getY(i)
    const p=cap(1,u/panelWidth(last,a),a,.005)
    v.setXYZ(i,p.x,p.y,p.z)
  }
  body.add(new THREE.Mesh(g,m))
 }
 marking('STELATO',0,1.026,.546,.011)
 marking('北汽新能源',-.602,.68,.167,.03)
 const plateTexture=canvasTexture(960,280,(c,w,h)=>{
   const g=c.createLinearGradient(0,0,0,h)
   g.addColorStop(0,'#f9ffef');g.addColorStop(.29,'#d5f8c1');g.addColorStop(1,'#65c971')
   c.fillStyle=g;c.fillRect(0,0,w,h)
   c.strokeStyle='#264831';c.lineWidth=7;c.strokeRect(11,11,w-22,h-22)
   c.fillStyle='#101c1a';c.textBaseline='middle';c.textAlign='center'
   const a=Array.from('皖LD0919T')
   a.forEach((ch,i)=>{
    c.font=i===0?'bold 146px "PingFang SC",sans-serif':'bold 186px Arial,sans-serif'
    c.fillText(ch,i*110+(i<2?74:112),h*.55,i===0?104:94)
   })
   c.fillStyle='#197c6b';c.beginPath();c.arc(260,147,23,0,TAU);c.fill()
   c.fillStyle='white';c.font='bold 37px Arial';c.fillText('E',260,149)
   c.fillStyle='#435b58'
   for(const x of [172,w-172])for(const y of [26,h-26]){c.beginPath();c.arc(x,y,7,0,TAU);c.fill()}
 })
 const pm=new THREE.MeshBasicMaterial({map:plateTexture,toneMapped:false})
 for(const s of sides){
   const holder=new THREE.Mesh(new THREE.BoxGeometry(.505,.16,.026),new THREE.MeshPhongMaterial({color:carbon}))
   holder.position.set(0,s>0?.732:.39,s>0?2.458:-2.557);body.add(holder)
   const plate=new THREE.Mesh(new THREE.PlaneGeometry(.48,.14),pm)
   plate.position.copy(holder.position);plate.position.z+=s*.014;plate.rotation.y=s>0?0:PI;body.add(plate)
 }
 const wheel=wheelGeometry(batch,env),wheels=[]
 for(const s of sides)for(const z of axles){
  const pivot=new THREE.Group(),tyre=wheel.clone(),front=z<0
  pivot.name=(front?'前':'后')+(s>0?'右':'左')+'轮轴'
  pivot.position.set(s*(front?S9T.frontTrack:S9T.rearTrack)/2,R,z)
  if(s<0)tyre.rotation.y=PI
  tyre.rotation.order='XYZ'
  pivot.add(tyre);group.add(pivot);wheels.push({pivot,tyre,front})
  const cal=batch(),red=0x7b1520
  const pts=range(14,t=>(front?.08:2.78)+(t-.5)*(front?1.12:.89))
  const arc=(r,a,x)=>V(s*x,r*sin(a),r*cos(a))
  const faces=[[.138,.025],[.136,.057],[.148,.067],[.193,.066],[.207,.049],[.207,.025],[.138,.025]]
  cal.skin(faces.map(([r,x])=>pts.map(a=>arc(r,a,x))),trim,red)
  for(const a of [pts[0],pts.at(-1)])cal.skin(faces.map(([r,x])=>[arc(r,a,x),arc(.17,a,.045)]),trim,red)
  cal.skin([.153,.157].map(r=>pts.slice(2,-2).map(a=>arc(r,a,.068))),trim,0x39101a)
  for(const f of [-.31,0,.31])cal.oval(arc(.177,pts[7]+f,.067).toArray(),[.002,.007,.007],trim,0x51141c)
  cal.finish(pivot)
 }
  // Contact shadow only, independent of the sun and shadow-map quality.
  const ao=canvasTexture(128,256,(ctx,w,h)=>{
    const pix=ctx.createImageData(w,h);
    for(let j=0;j<h;j++) for(let i=0;i<w;i++){
      const x=Math.abs(i/w-.5)*3.1,z=Math.abs(j/h-.5)*6.31;
      const d=Math.hypot(Math.max(x-.56,0),Math.max(z-1.9,0));
      const core=(pilot?.87:.69)*Math.exp(-2.3*d*d/.65);
      const wheel=pilot?1.12*Math.exp(-((x-.861)**2/.037+Math.min(((j/h-.5)*6.31-axles[0])**2,((j/h-.5)*6.31-axles[1])**2)/.083)):.8*Math.exp(-((x-.861)**2/.029+(z-1.525)**2/.079));
      pix.data[(j*w+i)*4+3]=Math.min(1,core+wheel)*255;
    }
    ctx.putImageData(pix,0,0);
  });
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(3.1,6.31),new THREE.MeshBasicMaterial({
    map:ao,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1
  }));
  shadow.name='接地阴影';shadow.rotation.x=-Math.PI/2;shadow.position.y=.016;group.add(shadow);

  let prevSpeed=0, pitch=0,lean=0;
  function update(speed=0,steer=0,braking=false,night=false,dt=0) {
    const step=clamp(dt,0,.1), mix=1-Math.exp(-9*step);
    const dark=clamp(Number(night)||0,0,1);
    const acceleration=step>0?(speed-prevSpeed)/step:0;
    prevSpeed=speed;
    pitch=lerp(pitch,clamp(acceleration*.002,-.024,.017),mix);
    lean=lerp(lean,clamp(-steer*speed*speed*.0026,-.035,.035),mix);
    body.rotation.set(pitch,0,lean);
    for(const {pivot,tyre,front} of wheels){
      tyre.rotation.x=(tyre.rotation.x-speed*step/R)%TAU;
      if(front) pivot.rotation.y=steer;
    }
    brake.color.setHex(braking?0xff3421:dark>.28?0xf4142b:0x9f1022);
    if(braking) brake.color.multiplyScalar(1.48);
    highStop.color.setHex(braking?0xff563e:0x5e0b12);
    running.color.setHex(dark>.28?0xe01c2d:0xa41023);
    lamp.color.setHex(dark>.28?0xecfcff:0xd5e8f1);
    stars.color.setHex(braking?0xffcb85:dark>.28?0xff3741:0x91303a);
    coat.reflectivity=.33-.281*dark;
    panes.reflectivity=.108-.079*dark;
    glass.reflectivity=.098-.074*dark;canopy.reflectivity=.265-.215*dark;
    metal.reflectivity=.46-.32*dark;
    pm.color.setScalar(1-.42*dark);
  }
  update();
  return {group,update,wheels};
}
