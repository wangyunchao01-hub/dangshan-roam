import * as T from 'three'
import {outlets} from './fountain-plan.js'
import {showTime} from './fountain-clock.js'
import {flower} from './landmark-plan.js'
import levels from './fountain-levels.json'
import {jtLite} from './jt-mode.js'

// One draw per layer. Columns follow a ballistic centre line. A second
// stream of droplets travels through each column with gravity and scatter.
const common=`
uniform float tm,dusk;
uniform vec2 score;
attribute vec4 jet;
attribute vec2 groupPhase;
varying vec3 tint;
varying float alpha;
const float pi=3.14159265;
float pulse(float a){return .5+.5*cos(a);}
float heightAt(float a,float k){
 float breath=pulse(tm*.62831853-1.2);
 float chase=pulse(tm*1.25663706-a*3.);
 float solo=pulse(tm*2.51327412+a*5.);
 float build=smoothstep(18.,24.,tm)*(1.-smoothstep(31.,39.,tm));
 float h=k<.5?1.35+chase*(1.8+2.1*breath)+score.y*.95:
   k<1.5?2.3+4.*solo+2.55*score.x+4.2*build:
   k<2.5?4.8+4.65*breath+5.*score.x+6.6*build:
   1.15+2.6*chase+2.6*score.y;
 return h*(.82+.18*breath);
}
vec3 arc(float t,float H){
 vec2 p=jet.xy+jet.zw*t;
 return vec3(p.x,.10+4.*H*t*(1.-t),p.y);
}
vec3 dyes(float a,float t){
 vec3 blue=vec3(.04,.59,1.),pink=vec3(1.,.12,.46);
 vec3 light=mix(blue,pink,smoothstep(.24,.85,pulse(tm*.62831853+2.*a)));
 light=mix(light,vec3(1.,.66,.14),smoothstep(.65,1.,pulse(tm*.314159265-1.58)));
 return mix(vec3(.76,.94,1.),light*(1.93-t*.77)+vec3(.064),dusk);
}
float rnd(float s){return fract(sin(s*35.75)*387.37);}
`
const column=`
 varying vec2 st;
 void main(){
  float a=groupPhase.y,k=groupPhase.x,t=position.y;
  float H=heightAt(a,k),w=(k>1.5&&k<2.5?.175:.082)*(.93+1.65*t);
  vec3 p=arc(t,H);
  vec3 dir=arc(t+.01,H)-p;
  vec3 side=normalize(cross(dir,cameraPosition-p));
  p+=side*position.x*w*(1.+.16*sin(66.*t+19.*tm+a*13.));
  st=position.xy;tint=dyes(a,t);
  alpha=.91-.39*t;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
const droplets=`
 void main(){
  float a=groupPhase.y,k=groupPhase.x,seed=position.x;
  float H=heightAt(a,k)*(1.03-.23*rnd(seed+.1));
  float t=fract(position.y+tm*sqrt(9.81/(8.*max(2.,H))));
  vec3 p=arc(t,H);
  float spray=.055+(.23+.061*H)*pow(t,1.31);
  p.xz+=spray*vec2(sin(129.*seed),cos(129.*seed))*rnd(seed+.25);
  tint=dyes(a,t)+vec3(.19);alpha=.92-.48*t;
  vec4 v=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp((135.+162.*rnd(seed+.33))/max(-v.z,1.),1.1,9.);
 }`
const ripple=`
 varying vec2 st;
 void main(){
  st=position.xy;
  float a=groupPhase.y;
  vec3 p=arc(position.z,1.);
  p.xz+=st*(position.z>.5?1.78:1.06);
  p.y=.075;
  tint=dyes(a,.035);alpha=.58+dusk*.35;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`
export function fountain(scene){
 const root=new T.Group();root.name='Lihua_Fountain';root.userData.jets=outlets.length
 scene.add(root)
 const uniforms={tm:{value:0},dusk:{value:0},score:{value:new T.Vector2()}}
 function layer(name,vs,fs,points=false){
  const g=new T.InstancedBufferGeometry(),p=[],idx=[]
  if(points){
   const count=jtLite?36:82
   for(let j=0;j<count;j++)p.push(j+.615,(j*.61803399)%1,0)
  }else{
   const n=name==='Spray'?22:1
   for(let side=0;side<(n===1?2:1);side++)for(let j=0;j<=n;j++){
    const b=p.length/3,t=n===1?j*2-1:j/n
    p.push(-1,t,side,1,t,side)
    if(j)idx.push(b-2,b-1,b,b,b-1,b+1)
   }
   g.setIndex(idx)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('jet',new T.InstancedBufferAttribute(new Float32Array(outlets.flatMap(q=>[q.x,q.z,q.dx,q.dz])),4))
  g.setAttribute('groupPhase',new T.InstancedBufferAttribute(new Float32Array(outlets.flatMap(q=>[q.kind,q.phase])),2))
  g.instanceCount=outlets.length
  const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
   vertexShader:common+vs,fragmentShader:`varying vec3 tint;varying float alpha;uniform float tm;
   `+(points?'':'varying vec2 st;')+`
   void main(){
    `+fs+`
    gl_FragColor=vec4(tint,alpha*mask);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`})
  const obj=points?new T.Points(g,m):new T.Mesh(g,m)
  obj.name=name;obj.frustumCulled=false;obj.renderOrder=2+root.children.length
  root.add(obj)
 }
 layer('Impacts',ripple,`float r=length(st);float mask=(1.-smoothstep(.01,.99,r))*(.75+.25*sin(43.*r-11.*tm));`)
 layer('Spray',column,`float mask=(1.-smoothstep(.12,.96,abs(st.x)))*(.8+.2*sin(12.*st.x+39.*st.y-19.*tm));`)
 layer('Mist',droplets,`float mask=1.-smoothstep(.08,.5,length(gl_PointCoord-.5));`,true)
 return (x,z,y,time,night)=>{
  const t=showTime(time)
  root.visible=y<385&&Math.hypot(x-flower[0],z-flower[1])<380
  if(!root.visible)return
  const u=t*20,i=Math.floor(u),f=u-i
  const sample=band=>(band[i]*(1-f)+band[(i+1)%band.length]*f)/255
  uniforms.tm.value=t;uniforms.dusk.value=night
  uniforms.score.value.set(sample(levels[0]),sample(levels[1]))
 }
}
