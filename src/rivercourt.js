// Illustrative fittings within the existing inner-east sports court.
import {box,pole,patch,PI,sin,cos} from './geom.js'
export function riverCourt(){
 const X=410.5,Z=235,cream=0xf9f7e5,teal=0x256460
 for(let i=0;i<40;i++){
  const a=i*PI/20
  patch('paint',X+1.8*cos(a),.032,Z+1.8*sin(a),.288,.076,a+PI/2,cream)
 }
 for(const s of [-1,1]){
  const at=d=>Z+d*s
  const rect=(x,y,z,w,h,b,c)=>box(X+x,y,at(z),w,h,b,c,0,'detail')
  rect(0,.135,15.33,1.02,.27,1.32,0x536260)
  rect(0,1.53,15.38,.26,2.99,.26,teal)
  rect(0,.98,15.38,.43,1.61,.41,0x24887e)
  for(const side of [-1,1])pole(X,2.06,at(15.38),X+side*.54,3.36,at(12.88),.053,teal)
  rect(0,3.03,14.12,.18,.2,2.56,teal)
  rect(0,3.49,12.80,1.81,1.07,.07,cream)
  for(const side of [-1,1]){
   rect(.87*side,3.49,12.80,.07,1.1,.092,teal)
   rect(0,3.49+.51*side,12.80,1.81,.07,.092,teal)
   rect(.29*side,3.28,12.757,.046,.47,.023,0xad4a28)
   rect(0,3.28+.212*side,12.757,.61,.046,.023,0xad4a28)
  }
  rect(0,3.07,12.66,.14,.05,.21,0xcc4c1e)
  const point=(a,r,y)=>[X+r*cos(a),y,at(12.41+r*sin(a))]
  for(let i=0;i<18;i++){
   const a=i*PI/9,b=(i+1)*PI/9
   pole(...point(a,.232,3.07),...point(b,.232,3.07),.018,0xd64117,5)
   pole(...point(a,.23,3.06),...point(b,.159,2.68),.007,cream,4)
  }
 }
}
