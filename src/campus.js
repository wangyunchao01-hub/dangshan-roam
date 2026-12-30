// School grounds, north-west block. Track and court proportions are inferred.
// All markings and fittings share the town's batched solid / paint materials.
import {PI,cos,sin,patch,box,pole,quad,poly} from './geom.js'

const white=0xf3f0d6
function stripe(x,z,w,d){
 patch('paint',x,.048,z,w,d,0,white)
}
function arc(x,z,r,a,b,n,width=.085,y=.048,c=white){
 const point=(i,off)=>{
  const t=a+(b-a)*i/n
  return [x+(r+off)*cos(t),y,z+(r+off)*sin(t)]
 }
 const s=width/2
 for(let i=0;i<n;i++)
  quad('paint',point(i,-s),point(i+1,-s),point(i+1,s),point(i,s),c)
}

function athletics(){
 const x=-364,z=-248.5,half=14
 patch('solid',x,.004,z,34,61,0,0xb3a794)
 function oval(r,y,c){
  const path=[]
  for(let s of [-1,1])for(let i=0;i<=32;i++){
   const a=PI*(i/32+(s<0?1:0))
   path.push([x+r*cos(a),z+s*half+r*sin(a)])
  }
  poly('solid',[path],y,c)
 }
 oval(15.15,.014,0x668c54)
 oval(11.05,.026,0x77a159)
 for(let k=0;k<=4;k++){
  const r=11+k
  for(const s of [-1,1]){
   stripe(x+s*r,z,.074,2*half)
   arc(x,z+s*half,r,s<0?PI:0,s<0?2*PI:PI,32,.074)
  }
 }
 for(const s of [-1,1]){
  stripe(x+s*13,z+s*half,4,.13)
  for(let j=0;j<4;j++)stripe(x+s*(11.5+j),z+s*(half-1.7*j),.9,.09)
 }
 // Infield with a small-sided pitch.
 stripe(x,z,17.5,.09)
 arc(x,z,3.2,0,2*PI,30)
 for(let s of [-1,1]){
  stripe(x+s*8.75,z,.09,39.5)
  stripe(x,z+s*19.75,17.58,.09)
  stripe(x,z+s*14.75,10,.09)
  for(let t of [-1,1])stripe(x+t*5,z+s*17.25,.09,5)
 }
}

function court(z,base,key){
 const x=-338.5
 patch('solid',x,.008,z,16.7,28.0,0,base)
 stripe(x,z,14,.08)
 arc(x,z,1.7,0,2*PI,32)
 for(let s of [-1,1]){
  const end=z+s*13,free=end-s*5.5,basket=end-s*1.55
  patch('solid',x,.028,end-s*2.75,4.6,5.5,0,key)
  stripe(x+s*7,z,.08,26.08)
  stripe(x,end,14.08,.08)
  stripe(x,free,4.6,.08)
  for(let t of [-1,1]){
   stripe(x+t*2.3,end-s*2.75,.08,5.5)
   stripe(x+t*6.18,end-s*.775,.08,1.55)
  }
  arc(x,free,1.7,0,2*PI,32)
  arc(x,basket,6.18,s<0?0:PI,s<0?PI:2*PI,32)
  // Cantilever and backboard face in towards midcourt.
  const post=end+s*.65,board=end-s*1.25
  pole(x,.01,post,x,2.95,post,.081,0x255766,8)
  pole(x,2.8,post,x,3.22,board,.065,0x255766,8)
  pole(x,2.16,post,x,3.03,post-s*1.05,.042,0x255766,6)
  box(x,3.35,board,1.77,1.03,.083,0xdce6e6)
  for(let t of [-1,1]){
   box(x+t*.29,3.3,board-s*.05,.045,.48,.02,0xb75336)
   box(x,3.3+t*.22,board-s*.05,.61,.044,.02,0xb75336)
  }
  arc(x,basket,.227,0,2*PI,16,.05,3.06,0xdd5a23)
 }
}

export function campus(){
 athletics()
 court(-260.5,0xb45f52,0x559488)
 court(-232,0x448e87,0x55847b)
}
