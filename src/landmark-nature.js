import * as T from 'three'
import {oval} from './landmark-plan.js'
import {tex,quad,pole,box,poly,patch,wall,move,cos,sin,PI} from './geom.js'
let seed=127
const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
export function natureMaterials(){
 const flower=tex(256,256,g=>{
  for(let i=0;i<79;i++){
   let a=R()*6.28,r=R()**.55*109,x=128+cos(a)*r,y=128+sin(a)*r
   g.fillStyle=i%5?'#929765':'#465337'
   g.beginPath();g.ellipse(x,y,13,6,a,0,7);g.fill()
   const n=5+R()*6
   for(let j=0;j<5;j++){
    const b=j*PI*.4+a
    g.fillStyle=i%3?'#fffcf4':'#e1e1de'
    g.beginPath();g.ellipse(x+cos(b)*n*.55,y+sin(b)*n*.55,n*.6,n*.42,b,0,7);g.fill()
   }
   g.beginPath();g.arc(x,y,n*.23,0,7);g.fillStyle='#e1bc44';g.fill()
  }
 },false)
 const marble=tex(512,512,g=>{
  g.fillStyle='#c4c3bb';g.fillRect(0,0,512,512)
  for(let i=0;i<2100;i++){
   const x=R()*512,y=R()*512,d=R()*34
   g.beginPath();g.ellipse(x,y,d,d*.64,.64,0,7)
   g.fillStyle=i%4?'#f6f8ff10':'#5a595924';g.fill()
  }
 })
 const rock=tex(512,256,g=>{
  g.fillStyle='#999d9b';g.fillRect(0,0,512,256)
  for(let i=0;i<360;i++){
   g.fillStyle=['#66564828','#362f2f49','#f6e5d123'][i%3]
   g.fillRect(R()*512,R()*256,13+R()*125,1+R()*5)
  }
  // Fractured strata with shifts in the bedding and small mica grains.
  const raw=g.getImageData(0,0,512,256),im=g.createImageData(512,256)
  for(let y=0;y<256;y++)for(let x=0;x<512;x++){
   const z=Math.floor(y+4*sin(x*.083)+2*sin(x*.192+y*.058)+4*sin(x*.037+y*.017))
   const u=4*(x+y*512),v=4*(x+((z+256)%256)*512)
   const crack=Math.abs(sin(x*.046+y*.035+sin(y*.14)*.31))
   const grain=21*sin(x*897.4+y*7.1)*sin(y*84.3+x*.94)+8*cos(x*.29+y*.37)+6*sin(x*.13-y*.48)
   for(let j=0;j<3;j++)im.data[u+j]=raw.data[v+j]*(crack<.035?.64:1)+grain
   im.data[u+3]=255
  }
  g.putImageData(im,0,0)
 })
 const reeds=tex(512,384,g=>{
  for(let i=0;i<116;i++){
   const x=R()*460+25,top=50+Math.abs(x-256)*.45+R()*145,j=R()*42-18
   g.beginPath();g.moveTo(x,385);g.quadraticCurveTo(x+j*.25,top+55,x+j,top)
   g.lineWidth=1+R()*2;g.strokeStyle=['#ab8846','#97874c','#685c2c','#a18a3f'][i%4];g.stroke()
   for(let k=0;k<6;k++){
    const y=top+(384-top)*(.24+R()*.71),d=(k%2?1:-1)*(20+R()*29),p=x+j*(384-y)/(384-top)
    g.fillStyle=['#7b8033','#978648','#767439','#b79851'][k%4]
    g.beginPath();g.moveTo(p,y+4);g.quadraticCurveTo(p+d*.52,y-54,p+d,y-58)
    g.quadraticCurveTo(p+d*.64,y-52,p,y-11);g.fill()
   }
   if(i%3)continue
   g.fillStyle=i%2?'#dbc28e':'#eddbb2';g.beginPath();g.ellipse(x+j,top-13,3.2,21,j*.012,0,7);g.fill()
  }
 },false)
 const stream=tex(128,256,g=>{
  for(let j=0;j<550;j++){
   g.fillStyle=j%4?'#c6edf652':'#fcffff85'
   g.fillRect(R()*128,R()*256,R()*3.5,8+R()*83)
  }
 })
 return {
  reedbed:new T.MeshLambertMaterial({map:reeds,side:T.DoubleSide,alphaTest:.34}),
  blossoms:new T.MeshLambertMaterial({map:flower,alphaTest:.39,side:T.DoubleSide}),
  granite:new T.MeshLambertMaterial({map:marble,side:T.DoubleSide,vertexColors:true}),
  cliff:new T.MeshLambertMaterial({map:rock,side:T.DoubleSide,vertexColors:true}),
  cascade:new T.MeshBasicMaterial({map:stream,transparent:true,opacity:.63,depthWrite:false,side:T.DoubleSide})
 }
}
function boulder(x,z,h,w,d,H,c){
 const n=17,jitter=Array.from({length:n},()=>R()*.418+.79)
 const ring=(y,r)=>jitter.map((f,i)=>{
  const a=i*2*PI/n
  return [x+cos(a)*w*f*r*(.93+R()*.14),h+y*H+H*R()*.29,z+sin(a)*d*f*r*(.94+R()*.12)]
 })
 let a=ring(0,.76)
 for(const [v,r]of [[.13,.98],[.74,1.02],[.89,.915],[1,.56],[1.01,0]]){
  const b=ring(v,r)
  for(let i=0;i<n;i++){
   const j=(i+1)%n;quad(x>2100?'granite':'cliff',a[i],a[j],b[j],b[i],c,[i/5,0,(i+1)/5,.52])
  }
  a=b
 }
}
export function waterfall(){
 seed=88
 // Layered rockery beside the terrace. All water effects stay off the boat circuit.
 for(const [x,z,w,d,h,n] of [[-98,-563,6,6,3.7,6],[-100,-552,5,5,3,6],[-101,-544,3.8,3.4,1.9,5],[-109,-561,4.2,6,2.7,6],[-118,-565,5.1,5,5.8,8],[-124,-566,4.8,4.7,6.6,10],[-115,-557,3.7,3.4,1.2,5],[-108,-548,3.5,2,1.04,4]]){
  for(let j=0;j<n;j++){
   const f=(1-j*.51/n)*(.81+.34*R())
   boulder(x+R()*1.94,z+R()*2.1,-1.39+j*h/n,w*f,d*f,h/n*1.37,[0xb5b9c1,0xc0b3aa,0xe0d4c7,0x76747c][j%4])
   if(j%2===0)boulder(x-w*f*.59,z+1.35+d*f*.68,-1.39+j*h/n,w*f*.55,d*f*.57,h/n*1.71,0xaaa197)
  }
 }
 for(const [x,z,y,end]of [[-122,-559.4,4.25,-1.19],[-118,-558.74,3.73,-1.2],[-112,-557.8,1.3,-1.2],[-104,-559,1.24,-1.21]]){
  for(let j=-2;j<=2;j++){
   const top=x+j*.275,foot=top+j*.06,fall=z+2.42+.55*R()
   const water=(i,s)=>{
    const t=i/9
    return [top+(foot-top)*t+s*(.22+.12*t)+.022*sin(i*5+j),y+(end-y)*t*t,z-1+(fall-z+1)*t+.038*sin(i*2.31)]
   }
   for(let i=0;i<9;i++)quad('cascade',water(i,0),water(i,1),water(i+1,1),water(i+1,0),0xffffff,[0,i/5,1,(i+1)/5])
   for(let k=0;k<13;k++)patch('cascade',foot+(R()-.5)*1.4,-1.172+R()*.09,fall+R(),.57,.77,R()*PI,0xffffff)
  }
 }
 for(let i=0;i<158;i++){
  const x=-123+R()*23,z=-557.2+R()*5.35
  const w=.27+R()**2*1.28
  boulder(x,z,-1.46,w,w*.69,w*.59+R()*.45,[0x827e76,0xb6b2a7,0x968c81,0x555854][i%4])
 }
 for(let i=0;i<153;i++){
  const x=-113+R()*16,z=-551+R()*7
  const d=.19+R()*.24
  poly('solid',[oval(x,z,R(),d,d*.82,10)],-1.165+R()*.047,i%4?0x547342:0x71804a)
  if(i%11===0)for(let k=0;k<6;k++){
   const p=k*PI/3
   pole(x,-1.135,z,x+.115*cos(p),-.97,z+.115*sin(p),.045,0xf4c1cd,5,.018)
  }
 }
 // Willow by the cascade.
 const X=-119,Z=-568
 pole(X,-1.3,Z,X-.48,6,Z,.41,0x554437,9,.19)
 for(let i=0;i<21;i++){
  const a=i*2.4,x=X+cos(a)*(2+R()*4.3),z=Z+sin(a)*(2+R()*4.3),h=9+R()*4
  pole(X-.48,5.4,Z,x,h,z,.132,0x6f5b43,6,.034)
  for(let j=0;j<28;j++){
   const u=x+R()*1.6-.8,v=z+R()*1.6-.8
   const w=.021+R()*.027,b=h-3-R()*5
   for(let k=0;k<9;k++){
    const t=k/10,p=x+(u-x)*t,q=z+(v-z)*t,H=h+(b-h)*t,l=.24+R()*.23
    const dx=cos(j+k)*.31,dz=sin(j+k)*.31
    quad('leaf',[p,H,q],[p+.096,H,q+.033],[p+.093+dx,H-l,q+dz],[p+dx,H-l-.04,q+dz],j%3?0x647933:0x84994b)
   }
   quad('leaf',[x,h,z],[x+w,h,z],[u+w,b+.4,v],[u,b,v],j%3?0x647933:0x86954b)
  }
 }
}
