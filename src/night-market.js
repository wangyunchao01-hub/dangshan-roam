import * as T from 'three'
import {box,patch,pole,quad,tex,wall,move,PI,hypot} from './geom.js'
import {wen,jin,wenAt,cables} from './market-plan.js'
import {drawSite} from './landmark-build.js'

const foods=['烤面筋','手工鱼丸','陕西镜糕','东北大碴粥','鸡蛋灌饼','炒凉皮','铁板鱿鱼','冰糖梨汤','砀山烫面','烤生蚝','铁板牛肉串','烫面肉夹馍','炸蘑菇','红糖冰粉','糖葫芦','桂花凉茶']
const labels=[...foods,'文化街','金悦城夜市','金悦城','童装','小玩具','鞋帽','串串香','鲜榨果汁']
const inks=['#9b2018','#10605e','#b03926','#4e2319','#edd29a','#22353d','#e3ab45','#236962']
const iron=0x393933,chrome=0xa3a49c,ivory=0xffebbc,red=0xb12c25
const lit='nightBulbs',sign='nightBoards'
function atlas(){
 return tex(2048,2048,g=>{
  for(const [i,name] of labels.entries()){
   g.save();g.translate(i%3*682,Math.floor(i/3)*256)
   const pale=i%8===4||i%8===6
   g.fillStyle=i===18?'#232e35':i===17?'#8f1d19':inks[i%8];g.fillRect(0,0,682,256)
   g.strokeStyle=g.fillStyle=pale?'#602518':'#ffe3a9';g.lineWidth=3
   g.strokeRect(9,10,664,236);g.strokeRect(15,16,652,224)
   g.textAlign='center';g.textBaseline='middle'
   g.font='900 147px '+(i%3===2?'"Songti SC",serif':'"PingFang SC",sans-serif')
   g.fillText(name,341,109,581)
   g.font='bold 33px sans-serif'
   g.fillText(i===17?'✦    砀   山    ·    夜   市    ✦':i===18?'商   业   博   览   中   心':i>=16?'·     砀   山     ·':i%2?'—   现 做 现 卖   —':'·    街 头 小 吃    ·',341,207)
   g.restore()
  }
 },false)
}
function board(i,x,z,a,w,h,b){
 const u=i%3*682,v=Math.floor(i/3)*256
 wall(sign,x,z,a,w,b,h,0xffffff,[(u+3)/2048,1-(v+253)/2048,(u+679)/2048,1-(v+3)/2048])
}
function trolley({x,z,a,w,d,i},large){
 const W=w/2,D=d/2,H=large?3.27:2.71+(i%4)*.057
 const point=(u,h,v)=>{const [p,q]=move(x,z,a,u,v);return [p,h,q]}
 const bar=(u,h,v,b,t,f,c,m='solid')=>box(...point(u,h,v),b,t,f,c,a,m)
 const post=(u,v,y,l,r,c,n=6,r2=r,m='detail')=>pole(...point(u,y,v),...point(u,l,v),r,c,n,r2,m)
 const canvas=(large?[0xae2722,0xd68a38,0x265750,0x8a2827]:[0xb51f2b,0xa01d20,0xd54f31,0xab3944])[i%4]
 const front=D-.24
 bar(0,.115,0,w,.065,d,0x565450)
 bar(0,.625,front,w,.75,.49,i%3?0x78452c:0x753127)
 for(let j=0;j<w/.156-1;j++)bar(-W+.098+j*.156,.611,D+.014,.123,.69,.026,i%3?0xad6745:0x933c2b,'detail')
 for(const y of [.27,.976])bar(0,y,D+.026,w,.05,.064,chrome,'detail')
 bar(0,1.02,front,w+.09,.088,.64,0xcaC1af)
 bar(0,1.13,-D+.09,w,2.08,.082,i%3?0x78493b:0x435048)
 bar(0,1.34,-D+.19,w,.06,.26,chrome)
 for(const u of [-W+.058,W-.058]){
  for(const v of [D-.05,-D+.05])bar(u,H*.5,v,.065,H,.062,iron)
  if(!large)for(const v of [-D+.31,D-.28]){
   pole(...point(u-.063,.286,v),...point(u+.063,.286,v),.168,iron,10)
   pole(...point(u-.067,.286,v),...point(u+.067,.286,v),.168,iron,10,.003)
   pole(...point(u+.069,.286,v),...point(u-.069,.286,v),.168,iron,10,.003)
  }
 }
 // Fabric pitched over a ridge; separate short contrasting valances.
 for(const s of [-1,1]){
  const y=H+(large?.61+.109*(i%4):.15+.07*(i%3)),l=W+.19,r=(D+.21)*s
  const p=point(-l,H,r),q=point(l,H,r),t=point(l,y,0),b=point(-l,y,0)
  quad('awning',p,q,t,b,canvas)
  quad('awning',point(-l,-.14+H,r),point(l,-.14+H,r),q,p,canvas)
  if(i%3!==1)for(let k=0;k<7;k++){
   const left=-l+k*(2*l/7),right=left+l/8
   quad('awning',point(left,H+.013,r),point(right,H+.013,r),point(right,y+.013,0),point(left,y+.013,0),i%3?0xd55738:0xe9c79a)
  }
  bar(0,H-.13,r,w+.38,.032,.04,ivory,'detail')
  quad('awning',point(l*s,H,-D-.21),point(l*s,H,D+.21),point(l*s,y,.012),point(l*s,y,-.012),canvas)
 }
 const bw=w*(large?.79:.97),bh=large?.81:.59
 bar(0,H-bh*.5-.074,D+.064,bw+.06,bh+.042,.112,iron)
 board(i,...move(x,z,a,0,D+.124),a,bw,bh,H-bh-.075)
 board(i,...move(x,z,a,-W*.4,D+.039),a,w*.49,.586,.329)
 // Patterned apron and a small upright bill of fare, set to the side of the cook.
 bar(W-.32,1.53,D-.53,.61,.87,.045,0x6e482a)
 bar(W-.32,1.53,D-.5,.557,.81,.015,0x15393a)
 for(let k=0;k<6;k++)bar(W-.32,1.83-k*.103,D-.48,.39-.048*(k%3),.033,.013,k%3?ivory:0xf4a33c,'detail')
 bar(0,H-.2,-D+.13,w-.06,.32,.092,canvas)
 if(large){
  for(const s of [-1,1]){
   const u=s*(W-.08)
   bar(u,1.02,-.13,.098,1.73,d-.36,canvas)
   bar(u,1.9,-.13,.103,.044,d-.36,ivory)
   bar(u,2.39,0,.082,.34,d,canvas)
  }
 }
 if(i%3===2){
  for(const y of [1.1,1.32,1.54])for(let k=0;k<4;k++){
   const u=W*.36+k*.092
   post(u,front,y,y+.098,.048,0xc32719)
  }
 }
 bar(0,H-bh-.139,D-.064,w*.88,.046,.072,ivory,lit)
 for(let j=0;j<3;j++){
  const u=W-.245-j*.131,h=1.27+.063*(j%2)
  post(u,front,1.061,h,.053,[0xd3541d,0xf9ca59,0xb53e17][j])
  post(u,front,h,h+.068,.043,ivory,6,.009)
 }
 if(i%3===0||i===10){
  bar(-.29,1.106,front,1.31,.083,.52,iron,'detail')
  for(let j=0;j<7;j++){
   const u=-.81+j*.17
   bar(u,1.164,front+.041,.019,.018,.59,0xd7ae6d,'detail')
   for(let k=0;k<3;k++)bar(u,1.19,front-.163+k*.115,.099,.086,.107,[0xbd5526,0x713522,0xe19b38][(j+k)%3],'detail')
  }
 }else{
  for(const u of [-.67,-.07]){
   post(u,front,1.061,1.26,.2,chrome,10,.245)
   post(u,front,1.26,1.36,.252,0xd7c1a4,10,.032);post(u,front,1.36,1.414,.037,iron)
  }
 }
 for(let k=0;k<5;k++)bar((k-2)*.32,1.52,-D+.2,.23,.32,.16,[0xc6a256,0x9c3a2f,0xe2d3b6][(k+i)%3],'detail')
 if(i%2===0){
  const u=-W+.16,v=D+.31
  post(u,v,H-.53,H-.29,.058,0xff7144,9,.174,lit);post(u,v,H-.29,H-.062,.174,0xff7144,9,.058,lit)
  post(u,v,H-.67,H-.53,.028,red)
 }
}
function strand(x,z,u,v,h,sag,n,lights){
 let prev
 for(let j=0;j<=n;j++){
  const k=j/n,t=[x+(u-x)*k,h-sag*4*k*(1-k),z+(v-z)*k]
  if(prev)pole(...prev,...t,.014,iron,4,.014,'detail')
  if(lights&&j&&j<n){
   box(t[0],t[1]-.074,t[2],.042,.147,.042,iron,0,'detail')
   pole(t[0],t[1]-.233,t[2],t[0],t[1]-.108,t[2],.05,j%4?0xffdd89:0xff9945,6,.063,lit)
  }
  prev=t
 }
}
function street(){
 for(const [j,z] of cables.entries()){
  const x=wenAt(z),next=cables[j+1]
  for(const s of [-1,1]){
   const u=x+s*6.26
   pole(u,0,z,u,7.25,z,.128,0x838076,8,.089)
   box(u,6.84,z,1.34,.093,.088,iron)
   if(next)for(const k of [-.52,0,.52])strand(u+k,z,wenAt(next)+s*6.26+k,next,6.92,.39,10,false)
  }
  strand(x-6.26,z,x+6.26,z,5.56,.82,14,true)
  if(!(j%2))strand(x-6.26,z,x+6.26,z,6.7,.39,9,false)
 }
 for(const [z,s] of [[33,-1],[69.7,1],[108,-1]]){
  const x=wenAt(z)+s*5.82
  for(let j=0;j<13;j++){
   const a=j*2.4,r=.17+.11*(j%4),u=x+r*Math.cos(a),v=z+r*Math.sin(a),h=2.59+j*.069
   const c=[0xd0312e,0x21aabb,0xffbb3d,0x567bc0,0xf792a1,0xfcefce][j%6]
   pole(x,1.09,z,u,h-.22,v,.006,0xd5cbb3,3)
   pole(u,h-.22,v,u,h,v,.01,c,7,.196);pole(u,h,v,u,h+.167,v,.196,c,7,.036)
  }
 }
 for(const [z,i,s] of [[17,16,-1],[40.7,19,1],[81,20,-1],[58,21,1],[125.6,16,-1]]){
  const x=wenAt(z)+s*6.16
  box(x,3.85,z,.17,1.16,3.33,iron,.0)
  board(i,x-s*.103,z,-s*PI/2,3.22,1.09,3.3)
 }
}
function plaza(){
 for(const [k,[[[l,t],,[r,b]],h]] of jin.buildings.entries()){
  const x=(l+r)/2,z=(t+b)/2,w=r-l,d=b-t
  if(k>=4){
   box(x,h/2,z,w,h,d,0xb9b0a2,0,'build')
   for(let floor=0;floor<h/3.15-1;floor++)for(const s of [-1,1]){
    for(let j=0;j<w-4;j+=4.36)box(l+2.1+j,1.98+floor*3.15,z+s*(d/2+.09),2.58,1.58,.18,0x4c6066,0,'build')
   }
   box(x,h,z,w+.45,.53,d+.45,0x595453,0,'build')
   continue
  }
  box(x,h*.5,z,w,h,d,0x957a61)
  box(x,h+.3,z,w+1.79,.6,d+1.79,0xd6b888)
  for(let j=0;j<w-8;j+=8)box(l+4+j,h+.64,z,.124,.16,d-.17,0x927d67)
  for(let j=0;j<w-18;j+=24){
   box(l+j+10,h+1.55,z-3,9,1.95,5,0x968e83)
   box(l+j+10,h+2.57,z-3,9.52,.18,5.35,0xccbfaa)
  }
  for(const [u,v,a,L] of [[x,b,0,w],[r,z,-PI/2,d],[x,t,PI,w],[l,z,PI/2,d]]){
   function band(dx,y,back,W,H,D,col,mat='solid'){
    const [m,n]=move(u,v,a,dx,back);box(m,y,n,W,H,D,col,a,mat)
   }
   band(0,h/2,.17,L,h,.33,0x34454f,'nightGlass')
   band(0,h-1.89,.54,L,3.78,.46,k?0xc39b78:0x4a4642)
   band(0,h-.19,.89,L,.089,.26,ivory,lit)
   for(let y=4.61;y<h-4.85;y+=4.65){
    band(0,y,.53,L,.69,.58,0xd7c6ad)
    band(0,y-.39,.84,L,.085,.15,ivory,lit)
   }
   for(let j=1;j<L-1;j+=3)band(j-L/2,(h-3.81)/2,.45,.125,h-3.81,.18,0xb3ae96,'detail')
   for(let j=5;j<L-3;j+=10){
    const s=j-L*.5
    band(s-4.52,(h-4.1)*.5+4,.93,.73,h-4.1,1.21,0xad8361)
    band(s-4.52,h*.5+2,1.57,.093,h-4.32,.058,0xffbc61,lit)
    band(s,4.57,1,8.22,1.5,1.73,0x292b2f)
    board([19,20,21,22,23,15,7][((j-5)/10+k)%7],...move(u,v,a,s,1.89),a,6.53,1.43,3.85)
   }
  }
  if(!k){
   box(l-2.1,12.6,-1190,1.5,16,23,0x463f37)
   board(18,l-2.89,-1190,PI/2,19.5,7.42,11.81)
   box(l-3.6,5.46,-1190,7.4,.67,25,0xe6c19b)
   box(l-7.36,5.52,-1190,.21,.19,25,ivory,0,lit)
  }
  if(!k)for(const a of [2730,2779]){
   box(a,13,b+2,20,15,1.34,0x383534)
   for(const s of [-1,1])box(a+s*9.79,13,b+2.75,.176,15,.2,ivory,0,lit)
   board(18,a,b+2.736,0,18.3,6.69,12.69)
   for(let j=0;j<6;j++){
    const m=a-7.5+3*j
    box(m,2.52,b+2.22,2.87,5.04,.23,0x967454,0,'nightGlass')
    box(m,2.32,b+2.39,.06,4.64,.097,0xd8c59e)
    box(m,4.57,b+2.39,2.87,.11,.11,ivory,0,lit)
   }
   box(a,5.78,b+4.1,21,.46,7.8,0xcdab87)
   box(a,5.62,b+8.02,21,.132,.138,ivory,0,lit)
  }
 }
 for(const [x,z] of jin.tables){
  pole(x,.13,z,x,.83,z,.144,iron)
  pole(x,.81,z,x,.913,z,.884,0xa9643d,12)
  pole(x,.913,z,x,.918,z,.884,0xeaac6b,12,.001)
  for(const i of [-1,1])for(const j of [-1,1]){
   const m=x+i*.846,n=z+j*.773
   pole(m,.12,n,m,.494,n,.236,red,7,.198)
   pole(m,.494,n,m,.502,n,.198,0xe25733,7,.002)
  }
 }
 // Small event platform framed in steel, opening onto the western aisle.
 box(2681,.48,-1238,24,.96,9,0x454348)
 box(2681,4.01,-1241,19.34,6.17,.58,iron)
 board(17,2681,-1240.66,0,19,5.92,1.01)
 for(const s of [-1,1]){
  box(2681+s*10.4,1.88,-1236,1.37,1.88,1.37,iron)
  for(const z of [-1241,-1234]){
   const x=2681+s*11.6
   box(x,4.46,z,.32,7,.32,chrome)
   for(let i=1;i<7;i++)box(x,1+i,z,.58,.081,.58,iron)
  }
  for(const z of [-1223,-1201,-1179,-1157]){
   const x=2681+s*11
   box(x,3,z,.22,6,.22,iron)
   if(z>-1223)strand(x,z,x-s*22,z-22,5.92,1.26,27,true)
   if(s>0)strand(x,z,x-22,z,5.9,1.22,21,true)
  }
 }
 box(2681,7.96,-1237.5,24,.37,8,0x373545)
 for(let j=-5;j<=5;j++)box(2681+2*j,7.64,-1233.7,.36,.34,.32,ivory,0,lit)
 for(const [k,x] of [2681,2730,2779].entries()){
  for(const s of [-1,1]){
   for(const z of [-1060,-1085,-1110,-1135]){
    box(x+s*11,3,z,.23,6,.23,iron)
    if(z>-1135)strand(x+s*11,z,x-s*11,z-25,5.91,1.39,31,true)
    if(s===1)strand(x+s*11,z,x-s*11,z,5.91,1.16,21,true)
    if(z>-1135)strand(x+s*11,z,x+s*11,z-25,5.93,.57,23,true)
   }
   box(x+s*11,3,-1060,.67,6,.67,red)
   box(x+s*11,3,-1059.62,.16,5.85,.1,ivory,0,lit)
  }
  box(x,5.39,-1060,22.65,.39,.82,0x734541)
  box(x,5.63,-1060,22.65,.092,1,ivory,0,lit)
  if(k!==1){
   for(let m=-4;m<=4;m++){
    const u=x+2*m
    pole(u,5.4,-1060,u,5.02,-1060,.03,iron)
    pole(u,5.03,-1060,u,4.63,-1060,.14,0xff5711,10,.355,lit)
    pole(u,4.63,-1060,u,4.21,-1060,.355,0xff5711,10,.14,lit)
    pole(u,4.21,-1060,u,3.91,-1060,.054,red)
   }
   continue
  }
  box(x,5.86,-1060,12.79,3.98,1.08,iron)
  board(17,x,-1059.432,0,12.54,3.73,4.01)
  board(17,x,-1060.568,PI,12.54,3.73,4.01)
 }
 for(const [,x,z] of jin.trees){
  box(x,.13,z,1.96,.28,2.7,0x969082)
  patch('lawn',x,.276,z,1.8,2.55,0,0x8d934f,[0,0,1,1])
 }
 for(let j=0;j<32;j++)for(const z of [-1050,-1147]){
  patch('paving',2660+j*5.53,.017,z,1.17,6,0,0x999384,[0,0,1,3])
 }
}
// Steam stays local to hot counters and follows the world clock while orbiting.
function steam(group,site){
 const seeds=[],base=[]
 for(const [k,{x,z,a,d,i}] of site.stalls.entries()){
  if(i>12||i===7||i===2)continue
  const [u,v]=move(x,z,a,-.4,d/2-.23)
  for(let j=0;j<11;j++){
   seeds.push(k*1.507+j*4.173)
   base.push(u,1.21,v)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(base,3))
 geo.setAttribute('seed',new T.Float32BufferAttribute(seeds,1))
 const mat=new T.ShaderMaterial({
  uniforms:{clock:{value:0},pixels:{value:720}},
  transparent:true,depthWrite:false,
  vertexShader:`attribute float seed;
   uniform float clock,pixels;
   varying float alpha;
   void main(){
    float phase=fract(clock*(.39+.11*cos(seed))+seed*.271);
    vec3 p=position+vec3(.14*sin(clock+seed)+.19*phase*phase,phase*.98,.11*cos(seed+clock*1.1));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    gl_PointSize=clamp((.13+.44*phase)*pixels/max(-eye.z,.1),1.,116.);
    alpha=.112*sin(3.14159*phase)*(1.-smoothstep(19.,43.,-eye.z));
   }`,
  fragmentShader:`varying float alpha;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(1.,.964,.87,alpha*(1.-smoothstep(.0,.25,dot(p,p))));
   }`
 })
 const cloud=new T.Points(geo,mat);group.add(cloud)
 return (t,y)=>{cloud.visible=y<25;mat.uniforms.clock.value=t;mat.uniforms.pixels.value=innerHeight}
}
export function makeMarkets(scene,mats,begin,finish){
 const map=atlas(),lights=new T.MeshStandardMaterial({vertexColors:true,emissiveMap:map,map,emissive:0xffffff,side:T.DoubleSide})
 const bulb=new T.MeshStandardMaterial({vertexColors:true,emissive:0xffaa47,side:T.DoubleSide})
 const fabric=new T.MeshStandardMaterial({vertexColors:true,roughness:.93,side:T.DoubleSide})
 const glass=new T.MeshStandardMaterial({vertexColors:true,roughness:.22,metalness:.4,emissive:0x315161})
 const sites=[wen,jin].map(area=>{
  const group=new T.Group();group.name=area.name
  begin({...mats,nightBoards:lights,nightBulbs:bulb,awning:fabric,nightGlass:glass})
  if(area===jin){drawSite(area);plaza()}else street()
  for(const item of area.stalls)trolley(item,area===jin)
  const refresh=finish(group,null,area.key),vapour=steam(group,area)
  scene.add(group)
  const [[l,top],,[r,b]]=area.bounds
  return (x,z,y,t)=>{
   group.visible=y>100||hypot(Math.max(0,l-x,x-r),Math.max(0,top-z,z-b))<(area===wen?369:1120)
   if(group.visible){refresh(x,z,y);vapour(t,y)}
  }
 })
 return (x,z,y,n,t)=>{
  lights.emissiveIntensity=.29+1.06*n;bulb.emissiveIntensity=.28+2.1*n
  glass.emissiveIntensity=.04+n*.62
  for(const tick of sites)tick(x,z,y,t)
 }
}
