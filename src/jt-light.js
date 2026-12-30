import {jtFill} from './jt-fill.js'
import {jtBeams} from './jt-motoring.js'
import * as T from 'three'
import {box,pole,move,eachLine} from './geom.js'
import park from './parks.json'
import d from './district.json'
import city from './data.json'
import {furniture,lights} from './environment.js'
import {atlas,atlasUV} from './city-atlas.js'
import {streetLights} from './newStreet.js'
import {oldPathLights} from './oldHigh.js'
import {oldLights} from './oldStreet.js'
import {campusLights} from './newHigh.js'
import {schools} from './satellites.js'
import {cityWide,jtWeight,jtLite} from './jt-mode.js'
import woodURL from './jt-surface-weathered_brown_planks_diff.webp'

const pi=Math.PI
function railLayout(x,z,u,v,a,len,fn){
 const n=Math.ceil(len/2.38)
 for(let i=0;i<n;i++)fn(...move(x,z,a,len*i/n),i%3===1&&len>3)
}
// Bridge deck coordinates, handrail and posts all reuse the walk collision line.
export function detailRail(x,z,u,v,a,len){
 const cx=(x+u)/2,cz=(z+v)/2
 box(cx,.059,cz,len+.02,.225,.136,0x4c4640,a,'jtSteel')
 box(cx,1.107,cz,len+.02,.035,.089,0x242829,a,'jtSteel')
 box(cx,1.162,cz,len+.064,.078,.135,0xbb8054,a,'jtOak')
 box(cx,1.203,cz,len+.05,.014,.118,0xcf9364,a,'jtOak')
 for(const y of [.335,.51,.687,.864,1.016])box(cx,y,cz,len+.02,.013,.015,0xb0b4ae,a,'jtSteel')
 railLayout(x,z,u,v,a,len,(m,k,lit)=>{
  const block=(h,w,r,l,c,mat='jtSteel')=>box(m,h,k,w,r,l,c,a,mat)
  block(-.743,.197,1.62,.201,0x675141,'build')
  block(.595,.087,1.04,.092,0x263034)
  block(.182,.17,.05,.15,0x3b4246)
  block(.259,.111,.127,.112,0x313337)
  block(1.081,.135,.04,.114,0x6e685a)
  for(const side of [-1,1]){
   const [b,c]=move(m,k,a,0,side*.049)
   for(const y of [.374,.963]){
    const [e,f]=move(b,c,a,0,.006*side)
    pole(b,y,c,e,y,f,.012,0xb4b9b7,6,.008,'jtSteel')
   }
  }
  if(lit){
   block(.86,.142,.267,.143,0x323539)
   block(.859,.146,.167,.148,0xffefce,'jtBulb')
   block(.993,.171,.033,.169,0x282b2e)
   block(.743,.151,.023,.156,0xaba388)
  }
 })
}
import {wen,jin} from './market-plan.js'
function lampData(){
 const items=[]
 const add=(x,z,h,r,k)=>{if(jtWeight(x,z)>.012)items.push([x,z,h,r,k])}
 if(cityWide){
  for(const site of [wen,jin])for(const {x,z,a,d} of site.stalls)add(...move(x,z,a,0,d/2+.24),2.17,site===jin?9.8:7.5,1.26)
  for(const z of [-1157,-1179,-1201,-1223,-1233])add(2681,z,5.7,18,.84)
  for(const [x,z] of jin.tables)add(x,z,3.9,6,.66)
  for(const x of [2681,2730,2779])for(const z of [-1060,-1085,-1110,-1135,-1152])add(x,z,5.81,17,.97)
 }
 for(const [kind,x,z] of park.objects){
  if(kind==='lamp')add(x,z,3.245,10.4,1)
  if(kind==='pavilion')add(x,z,3.27,8,1.18)
 }
 for(const [x,z,a,s] of lights)add(...move(x,z,a-s*pi*.5,2),7.39,21,1.17)
 for(const [kind,x,z,a,s] of furniture)if(kind==='light')add(...move(x,z,a-s*pi*.5,2.07),7.715,21,1.18)
 for(const points of park.rails)eachLine(points,(x,z,u,v,a,len)=>{
  if(jtWeight(x,z)>.8)railLayout(x,z,u,v,a,len,(m,k,lit)=>{if(lit)add(m,k,.855,3.92,1.35)})
 },false)
 if(cityWide)items.push(...streetLights,...oldLights,...oldPathLights,...campusLights)
 return items
}
function groundAtlas(items){
 // Linear data atlas. R and G are pools from path and street fixtures, B is contact occlusion.
 const c=document.createElement('canvas')
 atlas(c,cityWide?(jtLite?.5:1):(jtLite?1.6:3.2),(g,within,campus)=>{
 g.globalCompositeOperation='lighter'
 function glow(x,z,r,k,channel){
  if(!within(x,z,r))return
  const grad=g.createRadialGradient(x,z,0,x,z,r)
  for(const [p,b] of [[0,1],[.14,.91],[.33,.55],[.54,.22],[.75,.064],[1,0]])
   grad.addColorStop(p,'rgba('+channel+','+Math.min(1,b*k)+')')
  g.fillStyle=grad;g.fillRect(x-r,z-r,r*2,r*2)
 }
 for(const [x,z,h,r,k] of items)glow(x,z,r,k,h>=5?'0,255,0':'255,0,0')
 for(const [kind,x,z] of park.objects)if(jtWeight(x,z)>0)glow(x,z,kind==='lamp'?1.3:2.6,.8,'0,0,255')
 for(const ring of campus?schools.flatMap(s=>s.buildings.map(b=>b[0])):[...city.bld.map(b=>b[1]),...d.bld.map(b=>b[0])]){
  if(!ring.some(([x,z])=>within(x,z,16)&&jtWeight(x,z)>0))continue
  g.beginPath();for(const [x,z]of ring)g.lineTo(x,z);g.closePath()
  g.lineJoin='round'
  for(const [width,v]of [[11,28],[6,42],[3,56],[1.25,75]]){
   g.strokeStyle='rgb(0,0,'+v+')';g.lineWidth=width;g.stroke()
  }
 }
 })
 const tex=new T.CanvasTexture(c);tex.flipY=false
 return tex
}
function coronas(scene,points){
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points.flatMap(([x,z,h])=>[x,h,z]),3))
 geo.setAttribute('diameter',new T.Float32BufferAttribute(points.map(([x,z,h])=>h>6?6:h<1?1.05:2.6),1))
 const m=new T.ShaderMaterial({
  uniforms:{strength:{value:0},pixels:{value:600}},
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute float diameter;uniform float pixels;varying float fade;
  void main(){
   vec4 pos=modelViewMatrix*vec4(position,1.);
   float d=-pos.z;
   fade=smoothstep(.15,1.5,d)*(1.-smoothstep(120.,430.,d));
   pos.xyz*=max(.82,1.-.24/max(1.,d));
   gl_Position=projectionMatrix*pos;gl_PointSize=clamp(diameter*pixels/max(d,1.),3.,180.);
  }`,
  fragmentShader:`uniform float strength;varying float fade;void main(){
   float r=2.*length(gl_PointCoord-.5);
   float a=(.46*exp(-r*6.)+.6*exp(-r*r*134.))*(1.-smoothstep(.6,1.,r));
   gl_FragColor=vec4(1.,.71,.365,a*strength*fade);
  }`
 })
 const o=new T.Points(geo,m);o.name='嘉泰广场 · 暖光';o.renderOrder=4;scene.add(o)
 return k=>{o.visible=k>.02;m.uniforms.strength.value=k;m.uniforms.pixels.value=innerHeight*.98}
}

const declarations=atlasUV+`
varying vec3 jtPosW;
uniform float jtLightK;
uniform sampler2D jtPools;
uniform vec4 jtHead;
uniform vec4 jtBeams[5];
float jtHash(vec2 p){return fract(52.982*.5*fract(dot(floor(p),vec2(.06711,.005837))));}
`
const lighting=`
 vec2 jtPt=jtPosW.xz;
 float jtEdge=${cityWide?'1.':'1.-smoothstep(220.,305.,length(jtPt-vec2(160.,-490.)))'};
 if(jtEdge>.0){
  vec3 jtPower=texture2D(jtPools,cityUV(jtPt)).rgb;
  float jtY=jtPosW.y;
  float jtBase=1.-smoothstep(.10,2.,jtY);
  float jtLo=1.-smoothstep(2.5,6.5,jtY);
  float jtHi=1.-smoothstep(5.5,11.,jtY);
  vec3 jtFill=vec3(1.33,.77,.32)*jtPower.r*jtLo+vec3(1.17,.91,.61)*jtPower.g*jtHi;
  vec2 jtQ=jtPt-jtHead.xy;
  float jf=dot(jtQ,jtHead.zw),js=abs(dot(jtQ,vec2(-jtHead.w,jtHead.z)));
  float beam=smoothstep(2.1,4.1,jf)*(1.-smoothstep(8.,25.,jf))*(1.-smoothstep(.8+jf*.11,1.1+jf*.335,js));
  jtFill+=vec3(1.1,1.26,1.35)*beam*(1.-smoothstep(.28,1.22,jtY));
  #ifdef JT_ROAD
  if(jtLightK>.01){
   for(int i=0;i<5;++i){
    vec4 b=jtBeams[i];vec2 off=jtPt-b.xy;
    float fx=dot(off,b.zw),side=abs(dot(off,vec2(-b.w,b.z)));
    float lit=smoothstep(1.96,3.1,fx)*(1.-smoothstep(5.,18.,fx))*(1.-smoothstep(.72+fx*.1,1.12+fx*.26,side));
    jtFill+=vec3(.97,1.1,1.24)*lit;
    jtFill+=vec3(.52,.028,.008)*(1.-smoothstep(.4,2.9,abs(fx+2.54)))*(1.-smoothstep(.3,1.43,side));
   }
  }
  #endif
  outgoingLight+=jtLightK*jtEdge*jtFill*(diffuseColor.rgb+vec3(.015));
  outgoingLight*=1.-jtEdge*jtBase*(.13+.59*jtPower.b);
 }`
const masonry=`
 if(jtEdge>0.&&jtPosW.y<.021&&jtPosW.y> -1.85){
  float y=jtPosW.y,course=floor(y*3.2);
  float lateral=(jtPosW.x+jtPosW.z*.72)*1.35+course*.497;
  vec2 f=abs(fract(vec2(lateral,y*3.2))-.5);
  float seam=1.-smoothstep(.455,.498,max(f.x,f.y));
  float grain=jtHash(jtPt*59.+y*60.);
  float variation=.67+.44*jtHash(vec2(lateral,course))+.11*grain;
  float wet=smoothstep(-1.2,-.88,y+.057*grain);
  outgoingLight*=mix(vec3(1.),mix(vec3(.25,.34,.22),vec3(1.),wet)*variation*(.58+.42*seam),jtEdge);
 }`
const glass=`
 if(jtEdge>0.&&jtPosW.y>1.5){
  vec2 windowCell=vec2((jtPosW.x+.59*jtPosW.z)*.346,(jtPosW.y-1.1)/3.08);
  float lit=jtHash(windowCell);
  float reflectance=smoothstep(.003,.061,sampledDiffuseColor.b-sampledDiffuseColor.r);
  vec3 eyeDir=normalize(cameraPosition-jtPosW);
  float facing=abs(dot(normal,normalize(vViewPosition)));
  vec3 reflected=mix(vec3(.21,.28,.31),vec3(.5,.66,.84),smoothstep(-.06,.18,eyeDir.y+.12));
  outgoingLight+=jtEdge*reflectance*(1.-jtLightK)*(.09+.15*lit+.2*pow(1.-facing,2.))*reflected;
  outgoingLight+=jtEdge*reflectance*jtLightK*smoothstep(.80,.86,lit)*mix(vec3(.4,.53,.61),vec3(.86,.51,.22),jtHash(windowCell+3.));
 }`
export function addPilotLights(scene,mats){
 const points=lampData(),halo=coronas(scene,points)
 const wood=new T.TextureLoader().load(woodURL);wood.colorSpace=T.SRGBColorSpace;wood.wrapS=wood.wrapT=T.RepeatWrapping
 mats.jtOak=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x443832,shininess:26})
 mats.jtSteel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x595954,shininess:65})
 mats.jtBulb=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xffd591})
 jtFill.jtPools.value=groundAtlas(points)
 const values={jtBeams:{value:jtBeams},...jtFill,jtHead:{value:new T.Vector4()},jtWood:{value:wood}}
 function install(mats,keys){
 for(const key of keys){
  const road=key==='road'||key==='oldAsphalt'||key==='newRoad'
  const mat=mats[key],compile=mat.onBeforeCompile,old=mat.customProgramCacheKey()
  const extra=key==='build'?masonry:key==='outer'||key==='facade'?glass:key==='jtOak'?`
    vec2 grain=vec2(jtPt.x+jtPt.y,(jtPt.y-jtPt.x)*.061+jtPosW.y*1.71);
    outgoingLight*=.38+texture2D(jtWood,grain.yx*vec2(.8,.32)).rgb*3.4;`:''
  mat.customProgramCacheKey=()=>old+'-jt-atlas-'+key
  mat.onBeforeCompile=function(s,renderer){
   compile.call(this,s,renderer)
   Object.assign(s.uniforms,values)
   s.vertexShader='varying vec3 jtPosW;\n'+s.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n jtPosW=(modelMatrix*vec4(transformed,1.)).xyz;')
   s.fragmentShader=(road||key==='paint'?'#define JT_ROAD\n':'')+declarations+'uniform sampler2D jtWood;\n'+s.fragmentShader.replace('#include <opaque_fragment>',lighting+extra+'\n#include <opaque_fragment>')
  }
 }
 }
 install(mats,['lawn','walk','road','paving','woodwalk','districtLand','ground','build','outer','facade','paint','lampPost','detail','jtOak','jtSteel','solid'])
 const update=(dusk,night,car)=>{
  const k=.27*dusk+.73*night
  halo(k);values.jtLightK.value=k
  mats.jtBulb.emissiveIntensity=.046+1.95*k
  values.jtHead.value.set(car.x,car.z,Math.cos(car.a),Math.sin(car.a))
 }
 update.school=m=>install(m,Object.keys(m).filter(k=>k==='newRoad'||k==='oldAsphalt'))
 return update
}
