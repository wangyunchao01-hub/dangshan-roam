import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {tex,rnd,clamp} from './geom.js'
export function weather(scene){
 const light=new T.DirectionalLight(0xffefcb,2.55),ambient=new T.HemisphereLight(0xe0f0ff,0xe7c4ae,1.83)
 const sunDir=new T.Vector3(-.76,.94,-.49).normalize()
 scene.add(light,light.target,ambient)
 light.castShadow=true
 Object.assign(light.shadow.camera,{left:-61,right:61,top:61,bottom:-61,near:1,far:390})
 light.shadow.camera.updateProjectionMatrix()
 light.shadow.mapSize.set(...((navigator.maxTouchPoints>0)?[1024,1024]:[2048,2048]));light.shadow.normalBias=.032;light.shadow.bias=-.00018;light.shadow.radius=2.6
 scene.fog=new T.FogExp2(0xc9e5f2,.00233)
 let seed=tex(256,256,(g,w,h)=>{
  let a=g.createImageData(w,h)
  for(let i=0;i<w*h;i++){a.data[i*4]=rnd()*255;a.data[i*4+1]=rnd()*255;a.data[i*4+2]=rnd()*255;a.data[i*4+3]=255}
  g.putImageData(a,0,0)
 })
 seed.colorSpace=T.NoColorSpace;seed.anisotropy=1
 const sky=new T.Mesh(new T.SphereGeometry(7170,40,24),new T.ShaderMaterial({
  side:T.BackSide,depthWrite:false,
  uniforms:{sun:{value:sunDir},tm:{value:0},n:{value:0},night:{value:0},noiseTex:{value:seed}},
  vertexShader:`varying vec3 dir;
    void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform vec3 sun;uniform float tm,n,night;uniform sampler2D noiseTex;varying vec3 dir;
   float rf(vec2 p){return texture2D(noiseTex,p*.00390625).x;}
   void main(){
    vec3 d=normalize(dir);float h=max(0.,d.y);float g=max(0.,dot(sun,d));
    vec3 hor=mix(vec3(.70,.855,.955),vec3(.99,.396,.142),n);
    vec3 zen=mix(vec3(.078,.36,.735),vec3(.047,.071,.244),n);
    vec3 c=mix(hor,zen,pow(smoothstep(-.03,.68,h),.49));
    vec2 p=vec2(1.,1.25)*d.xz/(h+.035)*2.4+vec2(tm*.052,0.);
    float f=.51*rf(p)+.25*rf(p*2.1)+.14*rf(p*4.21)+.07*rf(p*8.4)+.03*rf(p*16.8);
    float cloud=smoothstep(.518,.707,f)*smoothstep(.018,.155,h);
    c=mix(c,mix(vec3(.97,.97,.96),vec3(1.,.632,.413),n)*(.81+f*.27),cloud*.90);
    c+=vec3(1.,.73,.5)*pow(g,8.)*.20+vec3(1.,.79,.46)*pow(g,170.)*.63;
    c+=vec3(2.,1.4,.7)*smoothstep(.99978,.99993,g);
    gl_FragColor=vec4(mix(c,mix(vec3(.043,.052,.075),vec3(.004,.009,.018),smoothstep(.0,.49,h)),night),1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-100;sky.frustumCulled=false;scene.add(sky)
 const rs=Reflector.ReflectorShader
 const water=new Reflector(new T.PlaneGeometry(3400,2700),{textureWidth:640,textureHeight:350,multisample:0,clipBias:.002,
 shader:{...rs,uniforms:{...rs.uniforms,tm:{value:0},n:{value:0},noiseTex:{value:null}},
 vertexShader:'varying vec2 plane;\n'+rs.vertexShader.replace('vUv =','plane=position.xy; vUv ='),
 fragmentShader:`uniform sampler2D tDiffuse,noiseTex;uniform float tm,n;varying vec4 vUv;varying vec2 plane;
 void main(){
  vec2 st=plane*vec2(.009,.044);
  vec2 w=texture2D(noiseTex,st*.56+vec2(tm*.005,tm*.016)).rg+texture2D(noiseTex,st*.29-vec2(tm*.004,tm*.009)).gr-1.;
  float dist=length(cameraPosition.xz-vec2(plane.x,-plane.y));
  vec2 uv=vUv.xy/vUv.w+vec2(w.x*.008,w.y*.033)*clamp(55./dist,.2,1.);
  vec3 ref=texture2D(tDiffuse,clamp(uv,.005,.995)).rgb;
  vec3 c=mix(vec3(.04,.258,.257),vec3(.026,.126,.162),n)+w.y*.021;
  c=mix(c,ref,clamp(.45+.2*w.x-cameraPosition.y/(dist+.1)*.21,.18,.68));
  c+=vec3(.26,.31,.28)*smoothstep(.65,.86,w.y);
  gl_FragColor=vec4(c,1.);
  #include <colorspace_fragment>
 }`}})
 water.material.uniforms.noiseTex.value=seed
 water.rotation.x=-Math.PI/2;water.position.y=-1.21;scene.add(water)
 let reflect=water.onBeforeRender,ctr=0,near=true
 water.onBeforeRender=function(...args){if(near||ctr++%5===0)reflect.apply(water,args)}
 const nightFog=new T.Color(0x2d3548),daySky=new T.Color(0xe0efff),sunset=new T.Color(0x899ade),dayFog=new T.Color(0xc9e2eb),fog2=new T.Color(0xe3a179),white=new T.Color(0xffebcb),orange=new T.Color(0xff9651)
 return (cam,x,z,t,n,low)=>{
  sky.position.copy(cam.position)
  const night=n*clamp((54-Math.hypot(x+17.1,z-20.05))/38)*clamp((60-cam.position.y)/29)
  sky.material.uniforms.night.value=night
  near=!low&&(Math.abs(z)>207||Math.abs(x)>394||cam.position.y>35)
  sunDir.set(-.76,.95-.64*n,-.46).normalize()
  for(let m of [sky,water]){m.material.uniforms.tm.value=t;m.material.uniforms.n.value=n}
  ambient.color.copy(daySky).lerp(sunset,n); ambient.intensity=1.88-.45*n
  light.color.copy(white).lerp(orange,n);light.intensity=2.35-.27*n
  scene.fog.color.copy(dayFog).lerp(fog2,n);scene.fog.density=cam.position.y>65?.00165:.0025
  ambient.intensity*=1-.78*night;light.intensity*=1-.88*night
  scene.fog.color.lerp(nightFog,night)
  light.target.position.set(Math.floor(x/3)*3,0,Math.floor(z/3)*3)
  light.position.copy(light.target.position).addScaledVector(sunDir,150)
 }
}
