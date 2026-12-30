import {landscapeAt} from './landmark-plan.js'
import course from './river-course.json' with {type:'json'}
// CC0 panoramas by Greg Zaal / Jarod Guest via Poly Haven. See 嘉泰样区.md.
import * as T from 'three'
import dayURL from './jt-kloofendal.jpg'
import eveningURL from './jt-qwantani.jpg'
import {schools,schoolAt} from './satellites.js'
import district from './district.json'
import {cityWide,jtLite} from './jt-mode.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import city from './data.json'
import {tex,rnd} from './geom.js'

const skyGL=/*glsl*/`
uniform sampler2D clearSky,lowSun;
uniform vec3 sun;
uniform float dusk,night;
varying vec3 dir;
void main(){
 vec3 d=normalize(dir);
 float h=max(0.,d.y),g=clamp(dot(sun,d),0.,1.);
 float u=(atan(d.z,d.x)-atan(sun.z,sun.x))*.15915494+.598;
 float v=.5+asin(clamp(h,0.,1.))*.3183099;
 vec3 day=textureLod(clearSky,vec2(u,v),.35).rgb*vec3(1.1,1.26,1.35);
 vec3 gold=textureLod(lowSun,vec2(u,v),.35).rgb*vec3(1.23,.84,.66);
 vec3 c=mix(day,gold,dusk);
 vec3 dark=mix(vec3(.064,.071,.112),vec3(.004,.009,.027),smoothstep(0.,.46,h));
 dark+=day*vec3(.012,.017,.031);
 c=mix(c,dark,night);
 vec3 haze=mix(mix(vec3(.65,.735,.805),vec3(.86,.486,.275),dusk),vec3(.06,.067,.11),night);
 c=mix(haze,c,smoothstep(-.036,.105,d.y)*.93+.07);
 c+=mix(vec3(1.,.93,.82),vec3(1.,.58,.21),dusk)*(1.-night)*(.38*pow(g,46.)+.45*pow(g,450.)+1.3*pow(g,5300.)+2.*smoothstep(.999951,.999974,g));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
const riverGL=/*glsl*/`
uniform sampler2D tDiffuse,noiseTex,shore;
uniform float tm,dusk,night;
uniform vec3 sun;
varying vec4 vUv;
varying vec3 plane;
vec2 ripples(vec2 q){return texture2D(noiseTex,q/256.).rg-.5;}
void main(){
 vec3 wp=plane,toEye=cameraPosition-wp;
 float dist=length(toEye);
 vec3 viewDir=normalize(toEye);
 float nearBank=wp.x>1060.?0.:texture2D(shore,clamp(${cityWide?'(wp.xz+vec2(1536.,1408.))/3072.':'(wp.xz+vec2(240.,890.))/800.'},.001,.999)).r;
 vec2 p=mat2(.86,.51,-.51,.86)*wp.xz;
 float t=tm*.73;
 vec2 s=ripples(p*vec2(.44,1.18)+vec2(t,.37*t));
 s+=.75*ripples(p*vec2(1.5,4.5)+vec2(-t*1.6,t)+s*.52);
 s+=.52*ripples(p*vec2(3.2,12.)-vec2(.84*t,2.7*t)+s*1.06);
 s+=(.22-.11*night)*ripples(p*vec2(17.,34.)+vec2(t,-t*3.6));
 s*=mix(1.,.65,nearBank);
 vec3 n=normalize(vec3(.052*s.x,1.,.068*s.y));
 float angle=clamp(dot(viewDir,n),0.,1.);
 float fresnel=.048+.86*pow(1.-angle,4.);
 bool flowerPool=wp.y>0.&&distance(wp.xz,vec2(1385.,-1434.27))<117.;
 if(flowerPool)fresnel+=.23;
 float sunlit=clamp(dot(reflect(-viewDir,n),sun),0.,1.);
 vec2 uv=vUv.xy/vUv.w;
 float intensity=clamp(42./dist,.19,1.);
 float stretch=1.+.52*dusk+.9*night;
 vec2 q=vec2(.012*s.x,.053*s.y*stretch)*intensity;
 vec3 refl=texture2D(tDiffuse,clamp(uv+q,.001,.999)).rgb*.62;
 refl+=texture2D(tDiffuse,clamp(uv+q*1.36+vec2(.0007,.0025)*stretch,.001,.999)).rgb*.24;
 refl+=texture2D(tDiffuse,clamp(uv+q*.69-vec2(.0008,.0035)*stretch,.001,.999)).rgb*.14;
 if(night>.02){
  vec3 blur=vec3(0.);
  for(int i=0;i<4;i++){
   vec2 offset=vec2(0.,(float(i)-1.5)*.009);
   blur+=texture2D(tDiffuse,clamp(uv+q*.86+offset,.001,.999)).rgb;
  }
  refl=mix(refl,.25*blur,night*.52);
 }
 vec3 deep=mix(vec3(.022,.078,.086),vec3(.048,.054,.060),dusk);
 deep=mix(deep,vec3(.002,.005,.013),night);
 if(flowerPool)deep*=.68;
 vec3 c=mix(deep,refl,clamp(.155+fresnel*.74+.06*s.y,.08,.94));
 c*=mix(.84,1.13,clamp(3.*angle,0.,1.))*(1.-.37*nearBank);
 c+=mix(vec3(1.,.98,.90),vec3(1.,.53,.15),dusk)*(1.-night)*(pow(sunlit,1750.)*2.+pow(sunlit,84.)*.11);
 c+=max(refl-.12,vec3(0.))*night*.65;
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
}`
export function jtWeather(scene){
 const light=new T.DirectionalLight(),ambient=new T.HemisphereLight(),sun=new T.Vector3()
 scene.add(light,light.target,ambient)
 light.castShadow=true
 Object.assign(light.shadow.camera,{left:-48,right:48,top:48,bottom:-48,near:1,far:460})
 light.shadow.camera.updateProjectionMatrix()
 const r=jtLite?1024:2048
 light.shadow.mapSize.set(r,r);light.shadow.bias=-.00014;light.shadow.normalBias=.023
 scene.fog=new T.FogExp2(0xd4e4ee,.0022)
 // Respect the existing RNG stream so the whole town keeps the same facade variants.
 const noise=tex(256,256,g=>{
  let a=g.createImageData(256,256)
  for(let i=0;i<a.data.length;i+=4){
   a.data[i]=rnd()*255;a.data[i+1]=rnd()*255;a.data[i+2]=rnd()*255;a.data[i+3]=255
  }
  g.putImageData(a,0,0)
 })
 noise.colorSpace=T.NoColorSpace;noise.anisotropy=1
 const size=cityWide&&!jtLite?2048:1024
 const shore=tex(size,size,g=>{
  g.fillStyle='black';g.fillRect(0,0,size,size)
  if(cityWide){g.scale(size/3072,size/3072);g.translate(1536,1408)}
  else {g.scale(1.28,1.28);g.translate(240,890)}
  const rings=[city.river,course.land,...city.islets]
  if(cityWide)rings.push(city.pond,...district.creek)
  for(let points of rings){
   g.beginPath()
   for(let [x,z] of points)g.lineTo(x,z)
   g.closePath()
   for(const w of [24,12,7,4,2]){g.lineWidth=w;g.strokeStyle='rgba(255,255,255,.3)';g.stroke()}
  }
 },false)
 shore.flipY=false;shore.colorSpace=T.NoColorSpace
 const pano=url=>{
  const image=new T.TextureLoader().load(url)
  image.colorSpace=T.SRGBColorSpace;image.wrapS=T.RepeatWrapping
  return image
 }
 const frame={sun:{value:sun},dusk:{value:0},night:{value:0}}
 const sky=new T.Mesh(new T.SphereGeometry(7200,44,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,uniforms:{...frame,clearSky:{value:pano(dayURL)},lowSun:{value:pano(eveningURL)}},
  vertexShader:'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:skyGL
 }))
 sky.name='TownSky';sky.frustumCulled=false;sky.renderOrder=-100;scene.add(sky)
 const rs=Reflector.ReflectorShader
 const water=new Reflector(new T.PlaneGeometry(3400,2700),{textureWidth:jtLite?512:1024,textureHeight:jtLite?288:576,multisample:0,clipBias:.002,
  shader:{...rs,uniforms:{...rs.uniforms,tm:{value:0},...frame,noiseTex:{value:null},shore:{value:null}},
   vertexShader:'varying vec3 plane;\n'+rs.vertexShader.replace('vUv =','plane=(modelMatrix*vec4(position,1.)).xyz; vUv ='),fragmentShader:riverGL}})
 const wu=water.material.uniforms
 Object.assign(wu,frame);wu.noiseTex.value=noise;wu.shore.value=shore
 water.rotation.x=-Math.PI/2;water.position.y=-1.21;water.name='环城河 · 风波与岸影';scene.add(water)
 // Share a single reflection texture. The river and every pond keep their
 // own world heights even when all three districts are visible together.
 function collectWater(){
  const vertices=[],indices=[]
  function append(geo,river=false){
   const p=geo.attributes.position,offset=vertices.length/3
   for(let i=0;i<p.count;i++){
    if(river)vertices.push(p.getX(i),p.getY(i),0)
    else vertices.push(p.getX(i),-p.getZ(i),p.getY(i)+1.21)
   }
   for(const k of geo.index.array)indices.push(k+offset)
  }
  append(water.geometry,true)
  for(const area of schools)scene.getObjectByName(area.title).traverse(o=>{
   if(o.name!=='nhPond')return
   append(o.geometry);o.visible=false
  })
  scene.traverse(o=>{if(o.name==='sitePond'){append(o.geometry);o.visible=false}})
  water.geometry.dispose()
  const geo=new T.BufferGeometry()
  geo.setIndex(indices);geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
  water.geometry=geo
 }
 water.material.side=T.DoubleSide
 const reflect=water.onBeforeRender
 let counter=0,rate=1,collect=cityWide
 water.onBeforeRender=function(...args){if(counter++%rate===0)reflect.apply(water,args)}
 const palette=(d,e,n)=>[d,e,n].map(k=>new T.Color(k))
 const skyColor=palette(0xd2e7ff,0xbac5ff,0x94baf2),ground=palette(0xffe2c1,0xf9b588,0x807598)
 const sunColor=palette(0xfff0d6,0xffa259,0x9bbeff),mist=palette(0xd1dee6,0xefba94,0x34405a)
 return (cam,x,z,t,d,low,nt=0)=>{
  const paint=(color,row)=>color.copy(row[0]).lerp(row[1],d).lerp(row[2],nt)
  if(collect){collectWater();collect=false}
  if(cityWide){
   // Retarget the reflector near a pond without moving the rendered water.
   const area=schoolAt(x,z),datum=landscapeAt(x,z)?.042:area&&!area.second&&!area.extension?(area.key==='old'?.086:.052):-1.21
   if(water.position.y!==datum){
    water.geometry.translate(0,0,water.position.y-datum)
    water.position.y=datum;counter=0
   }
  }
  sky.position.copy(cam.position)
  frame.night.value=nt;frame.dusk.value=d;wu.tm.value=t
  let altitude=.823-.712*d+.56*nt,azimuth=2.06+.42*d
  sun.set(Math.cos(azimuth)*Math.cos(altitude),Math.sin(altitude),Math.sin(azimuth)*Math.cos(altitude))
  paint(light.color,sunColor);paint(ambient.color,skyColor);paint(ambient.groundColor,ground);paint(scene.fog.color,mist)
  ambient.intensity=(1.21-.09*d)*(1-.66*nt)
  light.intensity=(3.31-.25*d)*(1-.93*nt)
  scene.fog.density=(cam.position.y>65?.0015:.00218)*(1+.24*nt)
  const w=landscapeAt(x,z)?.key==='flower'&&cam.position.y>34?139:48
  if(light.shadow.camera.right!==w){
   Object.assign(light.shadow.camera,{left:-w,right:w,top:w,bottom:-w})
   light.shadow.camera.updateProjectionMatrix()
  }
  light.target.position.set(Math.round(x/2)*2,0,Math.round(z/2)*2)
  light.position.copy(light.target.position).addScaledVector(sun,215)
  rate=jtLite?(low?4:2):low?2:1
 }
}
