// 砀山县实验小学本部，北河西路。外侧校牌与底层通道、操场侧门框、校舍分格参见
// https://www.sohu.com/a/406056861_825374 （老校区照片 6、9）。门洞横向位置、
// 窗距、绿化与门扇细部为照片比例估计。南口位置按百度南门标记，造型和南翼立面为推绘。
import * as T from 'three'
import {PI,cos,sin,tex,box,wall,quad,patch,move,poly,eachLine} from './geom.js'

const white=0xffffff
const tile=0xe7e5db, edge=0xf4efe2, metal=0xa5a9a3
const uv=(x,y,w,h)=>[(x+2)/1024,1-(y+h-2)/768,(x+w-2)/1024,1-(y+2)/768]

// One cut sheet for windows, sign, condenser grilles and notice cases.
// Use a local sequence so changes here never shuffle the rest of the town.
function sheet(g){
 let seed=407
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
 function grad(h,...colors){
  const paint=g.createLinearGradient(0,0,0,h)
  colors.forEach((c,i)=>paint.addColorStop(i/(colors.length-1),c))
  return paint
 }
 // Carved gilded lettering on a red-brown polished stone inset.
 rect(0,0,1024,128,grad(128,'#6a2720','#99422d','#733022'))
 for(let i=0;i<6700;i++)
  rect(rand()*1024,rand()*128,rand()*5,rand()*3,i%2?'#ffd99818':'#36171924')
 g.font='bold 94px "STKaiti","Kaiti SC","KaiTi","Songti SC","SimSun",serif'
 g.textAlign='center';g.textBaseline='middle'
 Array.from('砀山县实验小学').forEach((s,i)=>{
  const u=512+(i-3)*133
  g.fillStyle='#46170e';g.fillText(s,u+2,71)
  g.fillStyle=grad(128,'#dfa85e','#fff0b5','#f7c86e');g.fillText(s,u,67)
 })
 for(let i=0;i<8;i++){
  const north=i>=4,variant=i%4
  g.save();g.translate(variant*256,north?320:128)
  rect(0,0,256,192,'#514f49')
  rect(6,8,244,178,grad(192,'#182735','#67818e','#577181','#304552'))
  // Slight variation in blinds, missing reflections on open panes.
  const gap=[25,84,10,52][variant]
  for(let x=8;x<248;x+=6){
   if(x<gap||x>247-gap*.62)rect(x,10,6,171,x%12<6?'#e5decc86':'#f7e9d098')
  }
  if(variant===2)rect(13,61,111,116,'#26313a')
  g.fillStyle='#d7effc1b';g.beginPath()
  g.moveTo(8,67);g.lineTo(248,16);g.lineTo(248,70);g.lineTo(8,144);g.fill()
  for(let x of [7,125,242]){
   rect(x,7,7,178,'#f6f7f2');rect(x+6,7,2,178,'#989c9a')
  }
  for(let y of [7,54,178]){
   rect(7,y,242,6,'#e8e9e4');rect(7,y+5,242,2,'#aaaead')
  }
  if(north){
   for(let x=18;x<247;x+=14){
    rect(x,8,2,177,'#dedcd4');rect(x+2,8,1,177,'#808991')
   }
   for(let y of [41,113,168])rect(7,y,241,2,'#c7ccc9')
  }
  rect(3,3,250,9,'#171d2950');rect(4,9,6,176,'#2c28273b')
  rect(0,185,256,7,'#faf6eb')
  g.restore()
 }
 // Wall-mounted air-conditioners and the unlettered display above the gate.
 rect(0,512,192,128,'#ebe6dc')
 g.beginPath();g.arc(70,576,52,0,2*PI);g.fillStyle='#48535a';g.fill()
 for(let y=522;y<630;y+=5)rect(11,y,116,2,'#dbdbd3')
 rect(132,522,2,108,'#a6a69c');rect(151,536,25,8,'#668399')
 rect(192,512,512,128,'#221f24')
 for(let y=514;y<638;y+=4)for(let x=194;x<702;x+=4)
  rect(x,y,2,2,'#642921')
 rect(704,512,320,128,'#978263');rect(708,516,312,120,'#646a6b')
 for(let i=0;i<5;i++){
  const x=718+i*60
  rect(x,525,51,99,'#dcdacf');rect(x,525,51,16,['#7898aa','#b57551'][i%2])
  rect(x+6,548,39,26,['#bbac80','#909e94','#a2acbd'][i%3])
  for(let y=582;y<619;y+=6)rect(x+6,y,37,1.6,'#95938a')
 }
 // A single small window for the two staggered rows of stair lights.
 rect(0,640,128,128,'#595957');rect(5,652,118,110,'#e6e4dc')
 rect(12,656,104,98,grad(768,'#7e9ca4','#374f62'))
 rect(11,655,106,16,'#14263352');rect(3,759,122,8,'#f4f1e8')
 // Half-height vents and matching narrow lights.
 rect(128,640,256,128,'#555751');rect(133,652,246,107,'#42596a')
 for(let y=660;y<759;y+=14)rect(133,y,246,3,'#969e9f')
 rect(250,648,7,111,'#bdc2bc');rect(128,759,256,9,'#f2efe5')
}
function panels(g){
 g.fillStyle='#fafaf8';g.fillRect(0,0,256,256)
 for(let i=0;i<256;i+=64){
  g.fillStyle='#bbbcb7';g.fillRect(i,0,.83,256);g.fillRect(0,i,256,.83)
  g.fillStyle='#fff';g.fillRect(i+1,0,1,256);g.fillRect(0,i+1,256,1)
 }
}
export function schoolMaterials(){
 const map=tex(1024,768,sheet,false)
 const options={vertexColors:true,side:T.DoubleSide}
 return {
  schoolPanel:new T.MeshLambertMaterial({...options,map:tex(256,256,panels)}),
  schoolGlass:new T.MeshLambertMaterial({...options,map,emissiveMap:map,emissive:0xffffff,emissiveIntensity:.145})
 }
}

// Separate the south wings at the map entrance. Their oblique walls use
// the clipped model outlines so no shopfronts resume inside the school.
function wing(p,floors,id){
 const H=3.08*floors+1.1,step=(H-.6)/floors
 poly('roof',[p],H,0xaaa8a2)
 eachLine(p,(x,z,u,v,a,d)=>{
  const at=(t,b)=>move(x,z,a,t,-b)
  const strip=(t,y,b,w,h,r,c)=>{
   const [cx,cz]=at(t,b)
   box(cx,y,cz,w,h,r,c,a,'build')
  }
  wall('schoolPanel',...at(d/2,0),a+PI,d,-.05,H+.05,tile,[0,0,d/4,floors],.84)
  strip(d/2,.26,.034,d,.62,.11,0x9d9f9b)
  strip(d/2,H-.15,.055,d+.1,.30,.18,edge)
  strip(d/2,H+.14,-.085,d,.29,.16,0xc4c5bb)
  if(d<9)return
  const bays=Math.max(2,Math.round((d-1.5)/3.04)),pitch=(d-1.5)/bays
  for(let i=0;i<floors;i++){
   const h=.86+i*step
   for(let j=0;j<bays;j++){
    const x=.75+(j+.5)*pitch,w=pitch*.74
    wall('schoolGlass',...at(x,.048),a+PI,w,h,1.8,white,uv(((id+i+j)%4)*256,i?128:320,256,192))
    strip(x,h-.04,.076,w+.12,.09,.162,edge)
   }
  }
  for(const t of [.31,d-.31])strip(t,H/2,.093,.112,H-.4,.133,metal)
 })
}

function southEntrance([x,z]){
 const block=(t,y,b,w,h,r,c,m='build')=>box(x+t,y,z+b,w,h,r,c,0,m)
 const at=(t,y,b)=>[x+t,y,z+b]
 // Coping and side returns meet the two classroom ends. The map establishes
 // the entrance and facing only. There is no evidence of a vehicle route.
 patch('paving',x,.039,z-4,6.6,8.7,0,0xe2dfd7,[0,0,1.8,2.3])
 for(const side of [-1,1]){
  const t=side*3.7
  block(t,.96,-3.48,.42,2.03,7.23,tile)
  block(t,2.025,-3.48,.52,.14,7.24,edge)
  block(t,1.63,.024,.8,3.32,.84,0xb2aea3)
  block(t,3.329,.024,.86,.154,.9,edge)
  block(t,.214,.024,.82,.451,.87,0x797b76)
  block(t,1.87,.465,.386,1.13,.033,0x80685b)
  block(t,1.87,.485,.325,1.065,.018,0xffe2ae,'glow')
 }
 block(0,3.14,.048,6.64,.795,.536,0x8d8983)
 block(0,3.583,.048,7.12,.115,.738,edge)
 wall('schoolGlass',x,z+.324,0,5.7,2.801,.68,white,uv(0,0,1024,128))
 // Closed retractable gate and guides. Keep it aligned with the U outline.
 for(const y of [.185,1.47,1.602])block(0,y,.04,6.61,.066,.102,metal)
 const count=16,delta=6.22/count
 for(let i=0;i<=count;i++){
  const t=-3.25+i*delta
  block(t,.872,.039,.053,1.509,.106,0xc1c3c1)
  if(!(i%3))block(t,.125,.04,.122,.218,.128,0x4b5051,'detail')
  if(i===count)break
  for(const s of [-1,1]){
   const b=.04+s*.04
   quad('detail',at(t,.85-s*.58,b),at(t+.04,.85-s*.58,b),
    at(t+delta+.04,.85+s*.58,b),at(t+delta,.85+s*.58,b),0xbfc2c0)
  }
 }
 block(3.14,.852,.04,.327,1.671,.313,0x747c7c)
 block(3.14,1.32,.201,.29,.385,.027,0x303941)
}

export function school(p,floors,id,info){
 if(id==='schoolSouth')return southEntrance(info)
 if(id===408||id===409)return wing(p,floors,id)
 const [cx,cz,width,depth,a]=info
 const w=width/2,d=depth/2,H=3.08*floors+1.1
 const face=d-.69,end=w-.23,gate=8.05,span=7.38
 const left=gate-span/2,right=gate+span/2,opening=3.12
 const level=(H-.45)/floors
 const at=(x,z)=>move(cx,cz,a,x,z)
 const pos=(x,y,z)=>{const [u,v]=at(x,z);return [u,y,v]}
 const block=(x,y,z,b,h,r,c,m='build')=>{
  const [u,v]=at(x,z);box(u,y,v,b,h,r,c,a,m)
 }
 const pane=(s,x,y,z,b,h,uv,c=white)=>wall('schoolGlass',...at(x,s*z),s===1?a:a+PI,b,y,h,c,uv)
 const tileWall=(s,x,y,z,b,h,c=tile)=>{
  const u0=(s*x-b/2)/4,v0=y/level
  wall('schoolPanel',...at(x,s*z),s===1?a:a+PI,b,y,h,c,[u0,v0,u0+b/4,v0+h/level],.92)
 }
 // A real opening through the first floor, seen from both the river and track.
 // The closed grille corresponds to the solid collision footprint in data.json.
 const runs=[[-end,left],[right,end]]
 for(let [l,r] of runs){
  block((l+r)/2,(opening-.1)/2,0,r-l,opening+.1,2*face,0xc8c7bd)
  for(let s of [-1,1]){
   tileWall(s,(l+r)/2,-.08,face+.018,r-l,opening+.08)
   block((l+r)/2,.18,s*(face+.04),r-l,.45,.1,0x999b94)
  }
 }
 block(0,(H+opening-.34)/2,0,end*2,H-.34-opening,face*2,tile)
 for(let s of [-1,1]){
  tileWall(s,0,opening,face+.018,end*2,H-.34-opening)
  wall('schoolPanel',...at(s*(end+.018),0),a-s*PI/2,2*face,-.07,H-.27,tile,[0,0,face/2,floors],.86)
  block(s*end,.18,0,.14,.45,2*face+.14,0xa19f98)
 }
 // Recessed roof deck with two narrow fascia courses and a low coping.
 block(0,H-.30,0,width-.3,.1,depth-.72,0x999b97,'roof')
 for(let s of [-1,1]){
  block(0,H-.19,s*(d-.33),width-.16,.34,.29,0xd6d3c9,'roof')
  block(0,H-.048,s*(d-.29),width,.096,.56,edge,'roof')
  block(0,H-.395,s*(d-.45),width-.42,.11,.71,edge,'roof')
  block(s*(w-.21),H-.19,0,.22,.34,depth-.72,0xd9d5c9,'roof')
  block(s*(w-.16),H-.048,0,.32,.096,depth-1.12,edge,'roof')
 }
 function window(s,x,y,b,h,i,z=face,small=0){
  const rect=small===1?uv(0,640,128,128):small===2?uv(128,640,256,128):uv((i%4)*256,s<0?320:128,256,192)
  pane(s,x,y,z+.049,b,h,rect)
  block(x,y-.019,s*(z+.086),b+.068,.075,.154,edge,'detail')
 }
 for(let f=0;f<floors;f++){
  const base=f*level,y=base+.845
  // Long regular groups facing the playing field. The centre bay spans the gate.
  for(let j=0;j<9;j++)window(1,-18.77+2.564*j,y,2.01,1.82,f+j*3+id)
  for(let s of [-1,1]){
   if(f)for(let j=-1;j<=1;j++)window(s,gate+j*2.35,y,2.06,1.82,f+j+id,s<0?face+.205:face)
  }
  for(let j=0;j<3;j++)window(1,13.42+2.62*j,y,1.94,1.74,f+j+id)
  // On the north face, the stair bay has two columns of small windows.
  for(let j=0;j<4;j++)window(-1,-18.63+2.47*j,y,2.01,1.81,f+j+id)
  for(let j=0;j<3;j++)window(-1,-8.36+1.49*j,y,.93,1.92,f+j+id)
  for(let x of [-2.53,.02]){
   for(let k=0;k<2;k++)window(-1,x,base+.55+k*1.42,.83,.82,0,face,1)
  }
  window(-1,2.46,y,1.22,1.81,f+id)
  if(f){
   window(-1,14.11,y,1.58,1.59,f+id)
   for(let k=0;k<2;k++)window(-1,17.82,base+.76+k*1.25,1.96,.55,0,face,2)
  }
 }
 // Shallow return in the cladding above the entrance, vertical downpipes.
 block(gate,(opening+H-.35)/2,-face-.1,span+.66,H-opening-.35,.2,tile)
 tileWall(-1,gate,opening,face+.222,span+.66,H-opening-.36)
 for(let s of [-1,1]){
  for(let x of s<0?[-10.02,-4.11,left-.33,right+.31,15.98]:[-10.04,-4.41,left-.22,right+.25]){
   const nearGate=s<0&&(Math.abs(x-gate)<4.2)
   block(x,(H-.44)/2,s*(face+(nearGate?.29:.118)),.115,H-.44,.142,0xc5c4b6)
   for(let i=1;i<floors;i++)
    block(x,i*level+.19,s*(face+(nearGate?.29:.118)),.144,.058,.17,0xa4a397,'detail')
  }
 }
 // A few condensers, concentrated around the narrow end bay as in the photos.
 for(const [s,x,y] of [[-1,13.53,6.85],[-1,-6.16,3.38],[-1,-8.07,3.38],[1,15.03,3.64],[1,17.39,6.89],[1,15.02,9.86]]){
  if(y+.31>H)continue
  block(x,y,s*(face+.23),.88,.56,.43,0xd5d5cb,'detail')
  pane(s,x,y-.258,face+.462,.846,.514,uv(0,512,192,128))
 }
 // Interior of the passage, including the notice cases (no invented text).
 const [gx,gz]=at(gate,0)
 patch('paving',gx,.038,gz,span,depth-.02,a,0xd8d4ca,[0,0,1.55,2.3])
 for(let s of [-1,1]){
  const x=gate+s*span/2
  block(x-s*.027,.185,0,.056,.34,face*2,0x95978f)
  for(let z of [-2.42,2.42]){
   block(x-s*.045,1.63,z,.09,1.24,2.86,0x8c7358,'detail')
   wall('schoolGlass',...at(x-s*.107,z),a+s*PI/2,2.73,1.07,1.12,0xc6c6bc,uv(704,512,320,128))
  }
 }
 for(let z of [-3.92,0,3.92])block(gate,opening-.097,z,span,.19,.24,0xd6d2c6)
 // North gate. Its name is on the east side when facing south from the road.
 const plaque=right+3.77
 block(plaque,1.145,-d+.329,6.68,2.38,.583,0xa19d99)
 tileWall(-1,plaque,.02,d-.012,6.66,2.29,0xada8a4)
 block(plaque,2.37,-d+.315,6.81,.13,.627,0xd5cfc4)
 pane(-1,plaque,.684,d-.002,6.13,.967,uv(0,0,1024,128))
 block(plaque,2.98,-d+.348,6.54,1.15,.49,0x9a9995)
 pane(-1,plaque,2.522,d-.076,6.32,.914,uv(192,512,512,128))
 block(gate,3.486,-d+.358,span+.22,.694,.644,0x555450)
 pane(-1,gate,3.202,d-.004,span+.08,.576,uv(192,512,512,128))
 block(left-.4,1.58,-d+.341,.94,3.24,.666,0xd9ceba)
 block(left-.4,3.27,-d+.345,1.06,.155,.685,edge)
 // Retracted accordion gate, silver scissor stays and paired top rails.
 const n=12,delta=1.61/n,post=left+1.94
 for(let i=0;i<=n;i++){
  const x=left+.12+i*delta
  block(x,.905,-d+.167,.055,1.568,.087,metal)
  if(i%3===0)block(x,.169,-d+.167,.139,.198,.133,0x454949,'detail')
  if(i===n)break
  for(let s of [-1,1]){
   const z=-d+.165+s*.037
   quad('detail',pos(x,.93-s*.61,z),pos(x+.043,.93-s*.61,z),
    pos(x+delta+.043,.93+s*.61,z),pos(x+delta,.93+s*.61,z),0xc9c7c0)
  }
 }
 for(let y of [.25,1.51,1.67])block(left+.964,y,-d+.152,1.82,.052,.107,0xc9cbc5)
 block(post,.911,-d+.184,.42,1.58,.325,0x6f7677)
 block(post,1.27,-d+.012,.33,.37,.024,0x282f34)
 // Terracotta surround to the courtyard opening, with shallow planted ledges.
 const brick=0xb66e52
 block(gate,3.433,d-.368,span+.72,.63,.681,brick)
 for(let i=1;i<6;i++)block(gate,3.122+i*.103,d-.022,span+.69,.014,.027,0x97614c,'detail')
 for(let s of [-1,1])block(gate+s*(span/2+.18),1.56,d-.368,.36,3.12,.681,brick)
 // Two small fan palms visible beside the arch in the courtyard photograph.
 // Compressed across the planter depth so no solid part extends onto the track.
 function palm(x,h){
  const z=d-.335
  block(x,(h+.56)/2,z,.156,h-.56,.15,0x735542,'detail')
  for(let i=0;i<16;i++){
   const angle=i*2.39996,top=h+(i%3)*.17,tip=i%3===0?h-.39:h+.12+i%3*.18
   const leaf=(u,y,t)=>pos(x+cos(angle)*u-sin(angle)*t,y,z+.274*(sin(angle)*u+cos(angle)*t))
   const base=leaf(.01,h-.1,0),mid=leaf(.65,top+.15,0),end=leaf(1.02,tip,0)
   for(let s of [-1,1]){
    const c=s<0?0x658342:0x486236
    quad('detail',base,leaf(.43,top+.11,s*.13),leaf(.64,top+.09,s*.22),mid,c,undefined,.74)
    quad('detail',mid,leaf(.64,top+.09,s*.22),leaf(.92,tip+.07,s*.129),end,c)
   }
  }
 }
 for(let [l,r] of runs){
  const x=(l+r)/2,b=r-l-1.22,z=d-.34
  block(x,.19,z,b,.46,.674,0xb7b6ac)
  block(x,.419,z,b-.1,.036,.53,0x605746)
  block(x,.58,z,b-.14,.308,.53,0x4c6738,'detail')
  const count=Math.floor(b/.95)
  for(let i=0;i<count;i++){
   const u=x+(i+.5-count/2)*(b-.59)/count
   const h=.921+.135*sin(i*13.37)+(i%7===2?.54:i%5===0?.19:0)
   // Low faceted shrubs sit below the classroom sills.
   for(let j=0;j<6;j++){
    const pt=(k,t)=>pos(u+.62*cos(PI*k/3)*t,t===1?.66:t===.72?h*.77+.152:h,z+.325*sin(PI*k/3)*t)
    const leaf=[0x648145,0x729148,0x557843][(i+j)%3]
    quad('detail',pt(j+1,1),pt(j,1),pt(j,.72),pt(j+1,.72),leaf,undefined,.72)
    quad('detail',pt(j+1,.72),pt(j,.72),pt(j,0),pt(j+1,0),leaf)
   }
  }
 }
 palm(left-2.35,2.44)
 palm(right+1.77,2.69)
}
