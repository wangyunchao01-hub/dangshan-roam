import {flightPanel} from './flight.js'
// 隅子口西南角 C535 / 商铺 559。以用户实拍照片和视频前两秒为准。
// 墙面坐标 u 从左向右，d 向街面外伸。两边共用东北角及飞檐斜脊。
import * as T from 'three'
import {tex,move,wall,box,pole,quad,poly,patch,PI} from './geom.js'
const brass=0xd69636,light=0xffdc84,bronze=0x935514,ink=0x382523,red=0xb61910
const tile=[0x443326,0x302820,0x523c2b]
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const cells={}
function atlas(c){
 function tile(key,x,y,w,h,paint){
  c.save();c.translate(x,y);c.beginPath();c.rect(0,0,w,h);c.clip()
  cells[key]=[(x+2)/2048,1-(y+h-2)/2048,(x+w-2)/2048,1-(y+2)/2048]
  paint(w,h);c.restore()
 }
 function grad(h,...colors){
  const g=c.createLinearGradient(0,0,0,h)
  colors.forEach((s,i)=>g.addColorStop(i/(colors.length-1),s));return g
 }
 function rect(x,y,w,h,a){c.fillStyle=a;c.fillRect(x,y,w,h)}
 function outline(x,y,w,h,col,l=3){c.lineWidth=l;c.strokeStyle=col;c.strokeRect(x,y,w,h)}
 function txt(s,x,y,n,col,max,f=font){c.textAlign='center';c.textBaseline='middle';c.font='900 '+n+'px '+f;c.fillStyle=col;c.fillText(s,x,y,max)}
 const shine=grad(280,'#cc8b37','#fff3a5','#f5c15c','#fff8bc','#c78625')
 tile('sign',0,0,1536,320,(w,h)=>{
  rect(0,0,w,h,grad(h,'#41210e','#885422','#673a13','#3b190a'))
  for(let x=0;x<w;x+=8)rect(x,0,1,h,'#ffd27722')
  outline(8,8,w-16,h-16,'#b67424',14);outline(28,26,w-56,h-52,'#f9dc8b',4)
  for(let j=0;j<5;j++){
   let x=178+j*292
   for(let q=10;q>=0;q-=2){
    const col=q?'#3e1b04':shine
    if(j){txt('中国黄金'[j-1],x+q,166+q,237,col,269);continue}
    c.strokeStyle=col;c.lineWidth=24;c.beginPath();c.ellipse(x+q,164+q,116,90,0,0,2*PI);c.stroke()
    c.beginPath();c.moveTo(x-106+q,159+q);c.bezierCurveTo(x-25,84+q,x+21,226+q,x+107,145+q);c.stroke()
    rect(x-54+q,182+q,108,16,col)
   }
  }
 })
 tile('street',1536,0,512,160,(w,h)=>{
  rect(0,0,w,h,'#f0f2de');rect(4,4,w-8,98,'#066255')
  txt('芒 砀 中 路',256,54,66,'white',388);txt('南',38,51,34,'white',34);txt('北',473,51,34,'white',34)
  txt('S     MANGDANG  ZHONGLU     N',256,130,31,'#14252a',478,'Arial')
 })
 tile('name',1536,160,512,160,(w,h)=>{
  rect(0,0,w,h,grad(h,'#77401e','#b27a2f','#82431b'));txt('中国黄金',258,89,101,'#502604',478);txt('中国黄金',256,84,101,'#ffedab',478)
 })
 tile('carve',0,320,1024,160,(w,h)=>{
  rect(0,0,w,h,grad(h,'#47220f','#864319','#3b1706'));outline(5,7,w-10,h-14,'#d49846',6)
  for(let j=0;j<8;j++){
   c.save();c.translate(64+128*j,80);c.strokeStyle='#f2c064';c.lineWidth=4
   for(let i=0;i<8;i++){c.rotate(PI/4);c.beginPath();c.ellipse(0,-25,11,25,0,0,PI*2);c.stroke()}
   outline(-58,-57,116,114,'#da9844',3);rect(-9,-9,18,18,'#ffe196');c.restore()
  }
 })
 tile('panel',1024,320,1024,512,(w,h)=>{
  rect(0,0,w,h,grad(h,'#643511','#d29953','#f1c277','#a96628','#704019'))
  for(let i=0;i<4;i++){
   let x=256*i
   for(let k=0;k<4;k++){let a=6+9*k;outline(x+a,a,256-2*a,h-2*a,k%2?'#ffda80':'#683312',6)}
   for(let v of [66,368])outline(x+60,v,136,78,'#965724',6)
   outline(x+60,171,136,174,'#814a17',5)
   for(let dx of [53,203])for(let dy of [56,156,359,457]){rect(x+dx-10,dy-10,20,20,'#844916');rect(x+dx-5,dy-5,10,10,'#ffe8a8')}
  }
 })
 tile('arch',1024,832,512,768,(w,h)=>{
  rect(0,0,w,h,grad(h,'#8f8168','#ded3b4','#b5ae8b','#ebd9a4'))
  function arch(x,y,r,fill){
   c.beginPath();c.moveTo(x-r,h);c.lineTo(x-r,y);c.arc(x,y,r,PI,2*PI);c.lineTo(x+r,h);c.fillStyle=fill;c.fill();c.lineWidth=12;c.strokeStyle='#635638';c.stroke()
   c.lineWidth=5;c.strokeStyle='#ffedae';c.stroke()
  }
  arch(256,288,214,'#948769')
  for(let x of [159,353]){
   arch(x,351,80,grad(h,'#14212a','#233731','#1a3b34','#6a7941'))
   for(let y of [366,545,714])rect(x-81,y,162,10,'#bca260')
  }
  c.beginPath();c.arc(256,175,58,0,2*PI);c.fillStyle='#3c4433';c.fill();c.stroke()
 })
 tile('ad',0,480,1024,480,(w,h)=>{
  rect(0,0,w,h,grad(h,'#9c4941','#85302c','#6b1f1b'))
  txt('古井贡酒',324,177,126,'#f3dfbb',618,'STKaiti,serif');txt('年 份 原 浆',327,316,67,'#e9ca9a',490,'STKaiti,serif')
  rect(670,43,197,379,'#e5cfac');rect(680,112,177,302,'#802d20');outline(691,125,155,275,'#d0a569',6)
  rect(715,141,105,242,'#e2c18b');rect(888,55,57,90,'#702317');rect(896,146,43,46,'#f5d99b')
  c.fillStyle='#edcf90';c.beginPath();c.ellipse(918,292,73,128,0,0,PI*2);c.fill()
  Array.from('古井贡酒').forEach((s,i)=>{txt(s,768,171+60*i,51,'#50311f',54);txt(s,921,228+44*i,38,'#532b1a',52)})
 })
 tile('show',0,960,1024,1088,(w,h)=>{
  rect(0,0,w,h,grad(h,'#76472a','#ffedb1','#fffbe2','#ffdf9c','#886039','#654529'))
  for(let i=0;i<7;i++){rect(30+150*i,187,90,468,'#ffffec');rect(25+150*i,187,9,468,'#bb914d')}
  for(let x of [266,758]){
   for(let [r,color] of [[207,'#975519'],[195,'#ffc660'],[182,'#394f46'],[164,'#142a28']]){
    c.fillStyle=color;c.beginPath();c.roundRect(x-r,220+(208-r),r*2,479-(208-r),[85,85,0,0]);c.fill()
   }
   c.beginPath();c.moveTo(x-88,583);c.lineTo(x-42,543);c.lineTo(x-36,505);c.lineTo(x+36,505);c.lineTo(x+42,543);c.lineTo(x+88,583);c.lineTo(x+75,651);c.lineTo(x-75,651);c.closePath()
   c.fillStyle='#e0cfac';c.fill()
   for(let j=0;j<2;j++){
    c.beginPath();c.moveTo(x-57-j*24,276);c.quadraticCurveTo(x-48,486,x,493+j*46);c.quadraticCurveTo(x+48,486,x+57+j*24,276)
    c.strokeStyle='#f5c258';c.lineWidth=7;c.stroke();c.beginPath();c.ellipse(x,514+j*46,11,19,0,0,PI*2);c.fillStyle='#ffdf6f';c.fill()
   }
  }
  rect(0,68,w,38,'#dfb070');rect(0,118,w,17,'#fffce1')
  for(let i=0;i<14;i++){rect(34+73*i,113,7,65+17*(i%3),'#fffbe7')}
  for(let i=0;i<2;i++){
   let x=i*525+14;rect(x,662,470,318,'#815034');rect(x+10,678,450,126,'#fff9cf')
   rect(x+12,839,446,118,'#bb844d')
   for(let j=0;j<5;j++){
    rect(x+40+j*83,703,55,85,j%2?'#a52c14':'#fff')
    c.strokeStyle='#d79b32';c.lineWidth=7;c.beginPath();c.arc(x+68+j*83,720,21,0,PI);c.stroke()
   }
  }
  for(let x of [-250,40,500]){c.fillStyle='#d9f2ff33';c.beginPath();c.moveTo(x,0);c.lineTo(x+145,0);c.lineTo(x+702,h);c.lineTo(x+515,h);c.fill()}
 })
 tile('glass',1536,832,512,768,(w,h)=>{
  rect(0,0,w,h,grad(h,'#192c34','#65838c','#263e47','#bd9d72'));rect(0,420,w,132,'#eee3bf')
  rect(0,150,w,13,'#303537');rect(250,0,14,h,'#271f18');rect(0,498,w,11,'#2b2923')
 })
 tile('hotel',1024,1600,512,220,(w,h)=>{
  c.clearRect(0,0,w,h)
  txt('格 林 豪 泰 快 捷 酒 店',256,123,123,'#23e6a2',501)
 })
 tile('brand',1024,1820,512,150,(w,h)=>{c.clearRect(0,0,w,h);txt('格 林 豪 泰',256,77,132,'#31e7a0',508)})
 tile('door',1536,1600,512,448,(w,h)=>{
  rect(0,0,w,h,grad(h,'#a75d0b','#fff1a4','#af6824','#573016'))
  rect(57,18,398,384,'#805126');rect(69,26,374,364,'#d49439')
  rect(95,36,322,343,'#9a6a2d')
  for(let i=0;i<18;i++)rect(98+18*i,43,4,321,'#d49f51')
  rect(4,26,39,360,'#ffe481');rect(469,26,39,360,'#ffe481')
  txt('中国黄金',256,194,72,'#ffe677',335);txt('CHINA GOLD',256,249,30,'#f7dc98',340,'Arial')
  rect(0,300,512,6,'#fff3be');rect(168,347,176,54,'#5e3215')
 })
 tile('motto',1024,1970,512,78,(w,h)=>{rect(0,0,w,h,'#774319');txt('央企品牌  值得信赖',256,41,52,'#ffe194',479)})

}
export function goldMaterials(showScreen=true){
 const map=tex(2048,2048,atlas,false)
 const lightMap=tex(256,256,(c,w,h)=>{
  const g=c.createRadialGradient(128,128,0,128,128,127)
  g.addColorStop(0,'rgba(255,182,59,.95)');g.addColorStop(.47,'rgba(255,145,27,.34)');g.addColorStop(1,'rgba(255,158,23,0)')
  c.fillStyle=g;c.fillRect(0,0,w,h)
 },false)
 const trim=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0xffdf88,shininess:29,emissive:0xffb32c})
 trim.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
    totalEmissiveRadiance *= vec3(.25)+diffuseColor.rgb*1.12;`)
 }
 return {goldScreen:showScreen?flightPanel():null,goldAtlas:new T.MeshLambertMaterial({map,alphaTest:.43,emissiveMap:map,emissive:0xffffff,side:T.DoubleSide}),
 goldTrim:trim,
 goldHalo:new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:lightMap}),
 goldRed:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,emissive:0xff0e02})}
}
export function goldLight(m,n){
 m.goldAtlas.emissiveIntensity=.15+n*.77
 m.goldTrim.emissiveIntensity=.055+n*.74
 m.goldHalo.opacity=.316*n
 m.goldRed.emissiveIntensity=.018+n*.68
}

const G='goldTrim',R='goldRed',lamp='glow'
function tassels(x,y,z,k=1){
 const seg=(a,b,r,t,c,m=G)=>pole(x,y+a*k,z,x,y+b*k,z,r*k,c,12,t*k,m)
 for(let i=0;i<3;i++){
  const h=-i*.53
  seg(h,h-.092,.058,.104,light);seg(h-.09,h-.19,.105,.221,red,R)
  seg(h-.19,h-.31,.221,.23,0xea1a08,R);seg(h-.31,h-.44,.23,.105,red,R)
  seg(h-.44,h-.49,.105,.09,brass)
  for(let j=0;j<8;j++){
   let t=j*PI/4,u=k*Math.cos(t),v=k*Math.sin(t)
   for(let s of [1,-1])pole(x+.235*u,y+(h-.254)*k,z+.235*v,x+.117*u,y+(h-.254+s*.163)*k,z+.117*v,.008*k,0x87260c,4)
  }
 }
 seg(-1.54,-1.84,.036,.022,red,R)
}
function face(A,B,side,solo){
 const dx=B[0]-A[0],dz=B[1]-A[1],a=Math.atan2(dz,dx),w=Math.hypot(dx,dz),front=side===0,east=side<0
 const at=(u,d=0)=>move(...A,a,u,d)
 const point=(u,y,d)=>{const [x,z]=at(u,d);return [x,y,z]}
 const bar=(u,y,d,l,h,b,c,m=G)=>{const [x,z]=at(u,d);box(x,y,z,l,h,b,c,a,m)}
 const art=(name,u,y,d,l,h)=>wall('goldAtlas',...at(u,d),a,l,y,h,0xffffff,cells[name])
 const rod=(p,q,r,c,m=G,n=5)=>pole(...p,...q,r,c,n,r,m)
 const L=w,mid=L/2
 const left=east?.32:Math.SQRT2-1,right=side>0?.32:Math.SQRT2-1
 // Shop windows and the actual diagonal doorway. All ground fixtures stay close to the shell.
 const bays=front?3:Math.round(L/2.93)
 for(let j=0;j<bays;j++){
  const u=(j+.5)*L/bays,v=L/bays-.22,door=front&&j===1
  art(door?'door':'show',u,.18,.053,v,3.06)
  if(door){
   for(const s of [-1,1]){
    bar(u+s*.11,1.28,.18,.043,.85,.09,light)
    bar(u+s*(v/2-.087),1.58,.14,.082,2.73,.12,bronze)
    bar(u+s*(v/2-.178),1.95,.168,.082,1.9,.062,red,R)
   }
   bar(u,1.55,.116,.055,2.76,.09,bronze)
   bar(u,2.92,.166,v,.23,.108,bronze);art('motto',u,2.79,.237,v,.36)
   for(let i=0;i<2;i++)bar(u,.163+.097*i,.55-.19*i,v+.8-i*.26,.11,1.11-.38*i,0xc8b894,'solid')
   bar(u,.325,.31,v,.024,.54,0x982315,'solid')
  }else{
   for(let j=0;j<3;j++){
    const t=u+v*(j-1)*.27
    bar(t,.73,.161,.22,.22,.17,0xffedcf)
    bar(t,.62,.19,.33,.041,.24,light)
    bar(t,1.42,.112,.025,2.42,.05,light)
   }
   for(let s of [-1,1])bar(u+s*v*.444,1.66,.176,.057,2.82,.08,light,lamp)
   bar(u,.29,.122,v,.18,.17,bronze)
  }
  bar(u,3.16,.195,v,.067,.23,light,lamp)
 }
 for(let i=0;i<=bays;i++){
  const col=.157+(L-.314)*i/bays
  const [cx,cz]=at(col,.356)
  pole(cx,.12,cz,cx,3.41,cz,.153,0xaf752f,14,.135,G)
  for(const [h,r,shade] of [[.25,.236,0xe2c282],[.41,.191,brass],[3.05,.172,light],[3.18,.197,brass]]){
   pole(cx,h-.087,cz,cx,h+.085,cz,r,shade,10,r*.95,G)
   bar(col,h+.071,.35,2*r,.054,r*2,light)
  }
  const u=.115+(L-.23)*i/bays
  bar(u,1.76,.10,.254,3.5,.26,0xad7028,'build')
  for(let y of [.3,3.08,3.25])bar(u,y,.14,.28,.11,.28,light)
  for(let s of [-1,1])bar(u+s*.109,1.72,.236,.024,2.87,.025,brass)
 }
 const [px,pz]=at(mid,1.55)
 patch('goldHalo',px,.153,pz,L*1.33,5.6,a,0xffffff)
 for(const u of [L*.19,L*.5,L*.81]){
  wall('goldHalo',...at(u,.604),a,L*.81,3.55,4.69,0xffffff)
  wall('goldHalo',...at(u,.622),a,L*.53,.21,2.42,0xffffff)
 }
 bar(mid,3.58,.126,L,.74,.36,bronze)
 for(let j=0;j<bays;j++)art('carve',(j+.5)*L/bays,3.33,.319,L/bays-.08,.43)
 if(front){
  bar(mid,3.62,.399,L/bays+.02,.887,.16,bronze)
  art('name',mid,3.22,.481,L/bays-.09,.791)
  for(const s of [-1,1]){
   bar(mid,3.62+s*.418,.49,L/bays+.04,.046,.065,light)
   bar(mid+s*L/bays*.5,3.6,.492,.047,.856,.068,light)
  }
 }
 for(let j=0;j<bays;j++)art('panel',(j+.5)*L/bays,4.55,.058,L/bays-.05,2.27)
 for(let j=0;j<=bays;j++){
  let u=.1+(L-.2)*j/bays
  bar(u,5.72,.138,.153,2.41,.212,brass)
  bar(u,5.72,.253,.05,2.35,.034,light)
 }
 for(let y of [3.88,4.63,4.82,6.69,7.18,7.29])bar(mid,y,.2,L,.083,.39,light)
 for(let j=0;j<bays;j++)art('carve',(j+.5)*L/bays,6.74,.18,L/bays,.41)
 // Layered tile canopy. Neighbouring runs share the same 22.5 degree hip.
 function roof(y,depth,raise){
  const count=2*Math.floor(L/.484)+1,corners=[0,.24,.50,.76,1]
  const P=(u,f,off=0)=>{
   const d=f*depth,t=u/L,edge=Math.max(0,1-Math.min(u,L-u)/Math.min(2.55,L*.44))
   const delta=front?Math.max(0,Math.min(1,(.33-Math.abs(t-.5))/.077)):0
   return point(u+d*(t*(right+left)-left),y+.83*(1-f)**2+raise*(.22+.78*f*f)*edge**2+off+delta*(.235+.33*Math.exp(-(((Math.abs(t-.5)-.262)*30)**2))),d+.34*delta*f)
  }
  const colors=[0x4ce1ef,0x55c8fb,0xffab4e,0xff6963,0xa98cff,0x5cedbd]
  for(let i=0;i<count;i++){
   const u=L*i/count,v=L*(i+1)/count
   for(let j=1;j<corners.length;j++){
    const l=corners[j-1],r=corners[j]
    quad('build',P(u,l),P(u,r),P(v,r),P(v,l),tile[i%3])
    quad(G,P(u,l,-.11),P(v,l,-.11),P(v,r,-.11),P(u,r,-.11),brass)
    rod(P(u,l,.033),P(u,r,.033),.057,0xb98b52,'build')
   }
   quad(G,P(u,1,-.174),P(v,1,-.174),P(v,1),P(u,1),bronze)
   rod(P(u,1,-.132),P(v,1,-.132),.041,light,lamp)
   rod(P(u,1,.033),P(v,1,.033),.038,brass)
   rod(P(u,1,.075),P(u,1,.146),.046,colors[(Math.floor((east?i:side>0?count-1-i:Math.min(i,count-1-i))/5)+(y>6?1:3))%6],lamp)
   if(i%2===0){
    bar((u+v)/2,y-.28,.345,.128,.27,.714,brass)
    bar((u+v)/2,y-.417,.26,.273,.122,.42,light)
    bar((u+v)/2,y-.173,.414,.311,.102,.82,light)
   }
  }
  for(let i=0;i<count;i++){
   const u=L*i/count,v=L*(i+1)/count
   rod(P(u,0,.04),P(v,0,.04),.112,0x614427,'build')
  }
  for(let u of [0,L]){
   for(let j=1;j<corners.length;j++)rod(P(u,corners[j-1],.074),P(u,corners[j],.074),.088,light)
   rod(P(u,1,.06),P(u,1,.418),.043,light)
   if((u===0&&side>0)||(u===L&&east))continue
   const [x,h,z]=P(u,1,-.146);tassels(x,h,z,y>6?1:.88)
  }
 }
 roof(4.28,1.24,.84);roof(7.76,1.57,1.04)
 {
  const b=front?L*.49:L*.624,h=front?1.37:.95,y=front?5.22:5.73
  bar(mid,y+h/2,.282,b+.2,h+.16,.307,bronze)
  art('sign',mid,y,.448,b,h)
  for(let s of [-1,1]){
   bar(mid+s*(b/2+.047),y+h/2,.453,.075,h+.125,.093,light)
   bar(mid,y+h/2+s*(h/2+.05),.454,b+.146,.079,.101,light)
   bar(mid+s*b*.46,y+h-.31,.528,.103,.81,.075,red,R)
  }
  bar(mid,y+h+.089,.51,b,.097,.102,red,R)
  for(let i=-2;i<=2;i++)for(let n=0;n<3;n++){
   let [x,z]=at(mid+i*b*.211,.574)
   pole(x,y+h+.096,z,x,y+h+.132,z,.13-n*.03,red,9,.136-n*.03,R)
  }
 }
 if(!front){
  for(let i=0;i<=bays;i++){
   if(i>0&&i<bays)continue
   const [x,z]=at(.2+(L-.4)*i/bays,.399)
   pole(x,4.5,z,x,7.6,z,.104,brass,10,.096,G)
  }
  for(let y of [4.67,4.83,5.22])bar(mid,y,.444,L,.071,.114,bronze)
  for(let i=0;i<=20;i++)bar(i*L/20,4.99,.444,.051,.48,.061,brass)
 }

 if(solo)return
 const panelW=w
 bar(w/2,10.93,-.115,panelW,5.37,.19,0x583f38,'build')
 if(front){
  bar(w/2,10.93,-.006,panelW-.28,5.11,.05,0x413536,'build')
  wall('goldScreen',...at(w/2,.054),a,panelW-.30,8.55,4.79,0xffffff)
  for(let y of [8.49,13.39])bar(w/2,y,.032,panelW,.104,.116,bronze)
 }else if(east)art('ad',w/2,8.32,.025,panelW,5.21)
 else {
  bar(w/2,10.93,.002,panelW,5.22,.07,0x878788,'build')
  for(let i=0;i<5;i++)art('glass',w*(i+.5)/5,9.18,.055,w/5-.17,3.39)
 }
}
function hotel(q){
 poly('roof',[q],22.35,0x908b81)
 for(let i=0;i<4;i++){
  const A=q[(i+1)%4],B=q[i],w=Math.hypot(B[0]-A[0],B[1]-A[1]),a=Math.atan2(B[1]-A[1],B[0]-A[0])
  const at=(u,d=0)=>move(...A,a,u,d)
  const bar=(u,y,d,l,h,b,c,m='build')=>{const [x,z]=at(u,d);box(x,y,z,l,h,b,c,a,m)}
  const art=(name,u,y,d,l,h)=>wall('goldAtlas',...at(u,d),a,l,y,h,0xffffff,cells[name])
  bar(w/2,15.26,-.082,w,14.2,.16,0xe9dac1)
  const n=w>10?8:4
  for(let j=0;j<n;j++){
   const u=(j+.5)*w/n
   for(let y of [9.1,11.77,14.38,20.87])art('glass',u,y,.016,w/n-.31,y>19?.99:1.93)
   art('arch',u,17.07,.021,w/n-.07,3.19)
   if(i<2)wall('goldHalo',...at(u,.167),a,2.87,16.24,3.95,0xffffff)
  }
  if(w>12)bar(w/2,17.35,.069,1.47,9.83,.121,0x714838)
  for(let y of [13.92,16.73,20.57,22.04,22.39])bar(w/2,y,.076,w+.24,.15,.203,0x75604f)
  for(let y of [22.15,22.46])bar(w/2,y,.128,w+.26,.061,.22,0xffe4ab,'glow')
  if(i<2){
   art(i===0?'hotel':'brand',w/2,22.55,-.085,w*.84,1.73)
   for(let j=1;j<=7;j++)bar(w*j/8,23.09,-.17,.028,1.33,.035,0x3b4540)
  }
 }
}
export function goldShop(p,q,solo=false){
 const [a,b,c,d,e,f]=p
 if(!solo)poly('roof',[p],8.42,0x635949)
 if(!solo)poly('paving',[[f,a,b,c,d,[-10.65,30.18],[-11.47,13.15],[-34.1,12.75]]],.119,0xe0d8c8,5.4)
 for(let i=0;i<3;i++){
  const u=Math.hypot(c[0]-b[0],c[1]-b[1])/2+(i-1)*2.98
  wall('goldHalo',...move(...c,-PI*.75,u,1.9),-PI*.75,5.8,2.61,3.5,0xffffff)
 }
 for(const [A,B] of [[d,c],[c,b],[b,a],[a,f],[f,e],[e,d]]){
  const w=Math.hypot(B[1]-A[1],B[0]-A[0]),t=Math.atan2(B[1]-A[1],B[0]-A[0])
  const [x,z]=move(...A,t,w/2)
  if(!solo||A===d||A===c||A===b)wall('build',x,z,t,w,-.1,8.52,A===a?0x625d57:0xd1a85b)
  if(!solo&&A===a){
   wall('build',x,z,t,w,8.42,5.18,0x758087)
   wall('build',...move(x,z,t,0,.04),t,w,3.96,1.2,0x38414a)
   for(let k=0;k<4;k++)wall('goldAtlas',...move(...A,t,(k+.5)*w/4,.055),t,w/4-.135,9.18,3.39,0xffffff,cells.glass)
  }
  if(!solo&&(A===a||A===e||A===f)){
   const n=Math.floor(w/3.2)
   for(let j=0;j<n;j++)for(let k=0;k<2;k++)wall('goldAtlas',...move(...A,t,(j+.5)*w/n,.04),t,2.08,.95+3.13*k,1.94,0xffffff,cells.glass)
  }
 }
 face(d,c,-1,solo);face(c,b,0,solo);face(b,a,1,solo)
 if(!solo)hotel(q)
}
export function cornerBoard(x,z,a){
 pole(x,.13,z,x,3.76,z,.064,0x7a8384,7)
 box(x,3.42,z,3.22,1,.12,0xc1c2b7,a)
 for(let s of [-1,1])wall('goldAtlas',...move(x,z,a,0,s*.073),a+(s===1?0:PI),3.21,2.93,.976,0xffffff,cells.street)
}
export function pruned(x,z){return (x===-16.63&&z===11.27)||(x===-9.29&&z===18.76)}
export function winterTree(x,z){
 const stem=(u,y,v,w,h,q,r,b)=>pole(x+u,y,z+v,x+w,h,z+q,r,0x554236,6,b,'tree')
 stem(0,0,0,0,3.25,0,.147,.112)
 pole(x,.13,z,x,1.05,z,.157,0xcac4ae,6,.137,'tree')
 for(let j=0;j<5;j++){
  const a=j*2.39+x,u=Math.cos(a),v=Math.sin(a),h=4.24+.31*j
  stem(0,2.69+j*.11,0,u*.72,h,v*.72,.076,.038)
  for(let k=-1;k<2;k++){
   const w=.93*u+.47*k*v,q=.93*v-.47*k*u
   stem(u*.72,h,v*.72,w,h+.79,q,.041,.018)
   stem(w,h+.79,q,w+.12*u,h+1.45-.13*k,q+.12*v,.02,.005)
  }
 }
}
