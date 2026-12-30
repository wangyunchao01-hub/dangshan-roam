// Public park fittings. Local coordinates [t, f, y] run along the long side,
// towards the view and upwards. Positive f is the river side of a landing.
// Share the world batches and lighting. No new materials or per-frame work.
import {box,patch,quad,pole,move,PI,sin,cos} from './geom.js'

const oak=0xa8653c,cedar=0x824426,wood=0x673820,iron=0x354642,
 stone=0xb4b0a3,cap=0xd9d2be,bronze=0xbf8d4c,beamRed=0x813428

function local(x,z,a){
 const at=(t,f,y)=>{
  const [X,Z]=move(x,z,a,t,f)
  return [X,y,Z]
 }
 function beam(t,f,y,w,d,h,c,m='build'){
  box(...at(t,f,y),w,h,d,c,a,m)
 }
 function rod(p,q,r,c,m='detail',n=6,R=r){
  pole(...at(...p),...at(...q),r,c,n,R,m)
 }
 function face(p,q,r,s,c,m='detail',shade=1){
  quad(m,at(...p),at(...q),at(...r),at(...s),c,undefined,shade)
 }
 function contact(t,f,w,d,y=.053){
  patch('ao',...at(t,f,y),w,d,a,0xffffff)
 }
 return {beam,rod,face,contact}
}

function pavilion(x,z,a){
 const {beam,rod,contact}=local(x,z,a)
 // Light granite steps and four red lacquered columns with ashlar bases.
 contact(0,0,8.5,8.5)
 beam(0,0,.034,5.4,5.4,.195,stone)
 beam(0,0,.155,5.07,5.07,.087,cap)
 beam(0,0,.206,4.55,4.55,.024,0xaca69b)
 for(let t of [-1.88,1.88])for(let f of [-1.88,1.88]){
  contact(t,f,1.3,1.3,.225)
  beam(t,f,.302,.52,.52,.18,0x95938d)
  rod([t,f,.374],[t,f,.601],.24,stone,'build',8,.171)
  rod([t,f,.55],[t,f,3.29],.154,beamRed,'build',10,.138)
  for(let y of [.61,2.91,3.02])rod([t,f,y],[t,f,y+.045],.164,bronze,'detail',10)
  beam(t,f,3.225,.49,.49,.21,wood)
  beam(t,f,3.387,.76,.76,.14,beamRed)
 }
 const tile=0x344148,gray=0x546067,teal=0x245350
 // A swept hipped roof. Constructing all four elevations from the same
 // profile keeps the raised corner seams exactly coincident.
 for(let i=0;i<4;i++){
  const {beam,rod,face}=local(x,z,a+i*PI/2)
  beam(0,1.88,3.12,4.45,.248,.25,beamRed)
  beam(0,2.008,3.12,3.29,.015,.182,teal,'detail')
  for(let y of [3.047,3.19])beam(0,2.023,y,3.26,.018,.014,bronze,'detail')
  for(let side of [-1,1]){
   const t=side*1.88
   beam(t,1.88,3.414,1.22,.21,.127,wood)
   beam(t,1.88,3.479,.22,1.39,.131,beamRed)
   rod([t,1.88,2.64],[side*1.25,1.88,3.11],.092,beamRed,'detail',4)
   for(let k=0;k<3;k++)beam(side*(1.36+.175*k),1.88,3.3,.109,.16,.26,bronze,'detail')
  }
  const roof=(u,r,h=0)=>[u*r*.971,r*.971,5.47-2.038*(1-(1-r/3.2)**2)+.65*(u*r/3.2)**4+h]
  const steps=[.04,.78,1.45,2.1,2.62,2.96,3.2]
  for(let j=-8;j<8;j++){
   const u=j/8,v=(j+1)/8
   for(let k=1;k<steps.length;k++){
    const r=steps[k-1],s=steps[k]
    face(roof(u,s),roof(v,s),roof(v,r),roof(u,r),j%2?tile:0x3d4a50,'build')
    // Linear raised cover tiles along the pitched surface.
    face(roof(u,s),roof(u+.027,s,.035),roof(u+.027,r,.035),roof(u,r),gray)
    face(roof(u+.027,s,.035),roof(u+.053,s),roof(u+.053,r),roof(u+.027,r,.035),tile)
   }
   face(roof(u,3.2,-.16),roof(v,3.2,-.16),roof(v,3.2),roof(u,3.2),wood,'build')
   rod(roof(u,3.2,-.115),roof(v,3.2,-.115),.027,bronze,'detail',4)
   rod(roof(u,3.2),roof(v,3.2),.047,gray,'build',5)
   face(roof(u,3.2,-.16),roof(v,3.2,-.16),roof(v,2.24,-.27),roof(u,2.24,-.27),cedar,'build')
  }
  for(let j=1;j<steps.length;j++)rod(roof(1,steps[j-1],.03),roof(1,steps[j],.03),.105,gray,'build',7)
  rod(roof(1,3.12,.026),[3.028,3.028,4.48],.135,gray,'build',7,.03)
 }
 beam(0,0,3.457,4.42,4.42,.181,wood)
 beam(0,0,3.358,3.12,3.12,.04,teal,'detail')
 beam(0,0,3.33,.57,.57,.178,0xf2bd69,'qLight')
 beam(0,0,3.218,.62,.62,.056,wood,'detail')
 // Brass-coloured ridge finial.
 for(let [y,h,r,R,c]of [[5.24,.34,.33,.23,gray],[5.56,.16,.15,.214,bronze],[5.72,.27,.214,.061,bronze],[5.99,.17,.092,.005,bronze]]){
  rod([0,0,y],[0,0,y+h],r,c,'build',10,R)
 }
}

function pergola({beam,rod,contact}){
 beam(0,0,.044,10.58,3.51,.167,stone)
 beam(0,0,.14,10.42,3.36,.056,cap)
 for(let f of [-1.35,1.35]){
  for(let t of [-4.7,-1.57,1.57,4.7]){
   contact(t,f,1.36,.72,.175)
   beam(t,f,.335,.372,.372,.345,stone)
   beam(t,f,1.592,.208,.208,2.26,cedar)
   beam(t,f,.551,.243,.243,.11,iron,'detail')
   for(let s of [-1,1])rod([t,f,2.06],[t+s*.569,f,2.686],.098,oak,'detail',4)
   beam(t,f,2.61,.403,.322,.102,wood,'detail')
  }
  beam(0,f,2.769,10.8,.231,.216,wood)
  for(let t of [-4.7,-1.57,1.57,4.7])beam(t,f,2.764,.219,.257,.227,iron,'detail')
 }
 for(let i=-11;i<=11;i++)beam(i*.463,0,2.973,.094,3.8,.2,i%3?cedar:oak)
 for(let i=-2;i<=2;i++)beam(0,i*.819,3.106,10.43,.072,.072,wood,'detail')
}

function bench({beam,rod,contact}){
 contact(0,.03,2.89,1.23)
 // Slats, cast feet and tilted back.
 for(let i=0;i<5;i++)beam(0,-.124+i*.105,.478,1.92,.092,.051,i%2?oak:0xb37244,'detail')
 for(let i=0;i<3;i++)beam(0,-.226-i*.027,.606+i*.107,1.92,.045,.091,i%2?oak:0xb37244,'detail')
 for(let t of [-.775,.775]){
  beam(t,.028,.419,.079,.56,.079,iron,'detail')
  for(let f of [-.169,.247]){
   beam(t,f,.227,.066,.059,.411,iron,'detail')
   beam(t,f,.055,.119,.105,.067,iron,'detail')
  }
  rod([t,-.214,.397],[t,-.335,.866],.036,iron,'detail',5)
  beam(t,.245,.558,.05,.055,.23,iron,'detail')
  beam(t,0,.664,.066,.537,.054,iron,'detail')
 }
}

function lamp({beam,rod}){
 beam(0,0,.096,.393,.393,.233,stone,'detail')
 rod([0,0,.15],[0,0,.745],.131,iron,'lampPost',6,.094)
 rod([0,0,.634],[0,0,2.964],.075,iron,'lampPost',6,.049)
 for(let y of [.68,2.78])beam(0,0,y,.192,.192,.056,bronze,'detail')
 beam(0,0,2.97,.369,.369,.083,iron,'detail')
 beam(0,0,3.251,.264,.264,.507,0xffdfa8,'qLight')
 for(let t of [-.133,.133])for(let f of [-.133,.133])beam(t,f,3.25,.025,.025,.51,iron,'detail')
 beam(0,0,3.507,.42,.42,.062,iron,'detail')
 beam(0,0,3.569,.266,.266,.072,bronze,'detail')
 beam(0,0,3.638,.098,.098,.092,iron,'detail')
}

function fitness({beam,rod,contact}){
 const blue=0x1876a6,yellow=0xf5b62b,mat=0x537d73
 // Twin air walker and textured foot pads on a safety surface.
 beam(0,0,.043,3.2,1.9,.13,mat)
 for(let t of [-1.26,0,1.26]){
  contact(t,0,.88,.88,.114)
  rod([t,0,.098],[t,0,1.28],.076,blue)
  rod([t,0,.09],[t,0,.237],.14,yellow)
  beam(t,0,1.28,.15,.15,.079,yellow,'detail')
  rod([t,0,1.224],[t,-.491,1.224],.044,blue)
  rod([t,0,.769],[t,-.461,1.224],.029,blue)
  rod([t-.14,0,.973],[t+.14,0,.973],.083,yellow)
 }
 rod([-1.28,-.491,1.224],[1.28,-.491,1.224],.042,yellow)
 for(let s of [-1,1]){
  const center=s*.63
  for(let side of [-1,1]){
   const t=center+side*.489,f=side*s*.206
   rod([t,0,.974],[t,f,.325],.04,blue)
   rod([t,f,.325],[center+side*.163,f,.325],.042,blue)
   beam(center+side*.164,f,.364,.246,.419,.079,yellow,'detail')
   for(let j=-2;j<=2;j++)beam(center+side*.164,f+j*.068,.413,.21,.022,.022,iron,'detail')
   rod([center+side*.461,-.491,1.224],[center+side*.188,-.491,1.224],.05,iron)
  }
 }
}

function deck({beam,rod}){
 // The shore side is open. Continuous handrail and two lower rails protect
 // the water side and both returns, set 12 centimetres in from the edge.
 beam(0,0,.012,9.59,4.39,.247,wood)
 for(let i=0;i<22;i++)beam(0,i*.2-2.1,.164,9.6,.19,.058,[0xaf7245,0xa76a3e,0xb5784b,0xa36a44][i%4])
 for(let t of [-4.56,-1.52,1.52,4.56])for(let f of [-1.98,1.98]){
  rod([t,f,-1.68],[t,f,.067],.134,wood,'build',8)
 }
 function post(t,f){
  beam(t,f,.728,.132,.132,1.11,cedar)
  beam(t,f,.286,.167,.167,.195,iron,'detail')
  beam(t,f,1.327,.183,.183,.091,oak,'detail')
 }
 for(let i=-4;i<=4;i++)post(i*1.17,2.08)
 for(let s of [-1,1])for(let i=-2;i<=1;i++)post(s*4.68,i*1.04)
 for(let [y,b,h,c]of [[1.232,.16,.104,cedar],[.561,.054,.06,iron],[.915,.054,.06,iron]]){
  beam(0,2.08,y,9.46,b,h,c)
  for(let t of [-4.68,4.68])beam(t,0,y,b,4.26,h,c)
 }
 for(let i=-4;i<4;i++)for(let s of [-1,1]){
  rod([i*1.17+.077,2.08,.735-s*.174],[(i+1)*1.17-.077,2.08,.735+s*.174],.025,cedar,'detail',4)
 }
}

function rock({face,contact},x,z){
 contact(0,0,5.04,3.15)
 // A low elliptical granite bed, with a split, leaning limestone outcrop
 // and a planted skirt. Vary the facets locally, independently of city seed.
 let seed=(Math.round(x*157-z*53)>>>0)
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const bed=(k,s,y)=>[1.9*s*cos(k*PI/10),1.225*s*sin(k*PI/10),y]
 for(let k=0;k<20;k++){
  face(bed(k,1,-.06),bed(k+1,1,-.06),bed(k+1,1,.273),bed(k,1,.273),k%2?stone:0xc1bdae,'build',.63)
  face(bed(k,1,.273),bed(k+1,1,.273),bed(k+1,.906,.273),bed(k,.906,.273),cap,'build')
  face(bed(k,.906,.273),bed(k+1,.906,.273),bed(k+1,.85,.207),bed(k,.85,.207),stone)
 }
 for(let k=1;k<19;k+=2){
  face(bed(0,.884,.215),bed(k,.884,.215),bed(k+1,.884,.215),bed(k+2,.884,.215),0x566238,'build')
 }
 const colors=[0x929388,0x83857c,0x767769,0xaaa798,0x9c988b]
 function crag(t,f,w,d,h,lean){
  let ring
  for(let [y,r]of [[0,.89],[.33,1.05],[.59,.69],[.86,.9],[.98,.38],[1.01,.09]]){
   const next=[]
   for(let i=0;i<7;i++){
    const a=2*PI*(i+.28*y)/7,l=r*(.79+.21*random())
    next.push([t+w*l*cos(a)+y*lean,f+d*l*sin(a),.196+h*(y+.038*random())])
   }
   if(ring)for(let i=0;i<7;i++){
    const j=(i+1)%7
    face(ring[i],ring[j],next[j],next[i],colors[Math.floor(random()*colors.length)],'build',.75)
   }
   ring=next
  }
  face(ring[0],ring[1],ring[2],ring[3],stone)
  const ctr=ring[3].map((u,k)=>(u+ring[6][k])*.5)
  face(ring[3],ring[4],ring[5],ring[6],stone)
  face(ring[0],ring[3],ctr,ring[6],stone)
 }
 crag(-.417,-.114,.522,.417,1.674,.353)
 crag(.452,-.17,.416,.496,1.162,.258)
 crag(-.882,.03,.291,.295,.628,-.104)
 crag(.169,.409,.305,.23,.52,-.082)
 for(let i=0;i<24;i++){
  const [t,f]=bed(i*20/24,.698+.018*random(),.26)
  const h=.31+random()*.204
  for(let j=0;j<5;j++){
   const a=j*PI*.4+random()*.3,b=a+.71
   const u=(angle,r,y)=>[t+r*cos(angle),f+r*sin(angle),y]
   face(u(a-.36,.072,.216),u(b,.071,.216),u(b,.248,h-.078),u(a,.201,h+.028),j%2?0x849642:0x627d31,'leaf',.58)
  }
  if(i%3){
   const c=i%2?0xffcf5a:0xe67d75
   for(let j=0;j<3;j++){
    const u=t+.18*(random()-.5),v=f+.18*(random()-.5)
    face([u-.061,v,h],[u,v+.06,h+.044],[u+.065,v,h],[u,v-.068,h+.051],c,'detail')
   }
  }
 }
}

const constructors={pergola,bench,lamp,fitness,deck,rock}
export function gardenFurniture(objects){
 for(const [kind,x,z,a=0] of objects){
  if(kind==='pavilion')pavilion(x,z,a)
  else constructors[kind]?.(local(x,z,a),x,z)
 }
}
