import {PI,cos,sin,move,box,wall,quad,min,max,pole} from './geom.js'

// local axes are derived from the actual rotated rectangle, even for oblique lanes
export function slope(meta,H,colour,commercial,id){
 let [x,z,w,d,a]=meta
 // The corner gallery has separate gables over its west, south and north fronts.
 // Outer roof planes trim one another along the valleys at their intersections.
 if(id==='lihua11'){
  for(const side of [-1,1]){
   const [u,v]=move(x,z,a,0,side*14)
   slope([u,v,w,21,a],H-.015,colour,true)
  }
 }
 if(d>w){a+=PI/2;[d,w]=[w,d]}
 const e= commercial?.86:.16
 const A=w*.5+e,B=d*.5+e,L=H+.11,rise=min(commercial?4.05:2.55,d*(commercial?.176:.15))
 const roof= commercial?0x404855:colour
 const at=(s,t,y)=>{let [u,v]=move(x,z,a,s,t);return [u,y,v]}
 const strip=(s,t,y,width,height,depth,c,m='roof')=>{
  const [u,v]=move(x,z,a,s,t)
  box(u,y,v,width,height,depth,c,a,m)
 }
 const light=0xffd789,beam=0x805438
 strip(0,0,H-.025,2*A,.29,2*B,commercial?beam:roof)
 for(let side of [-1,1]){
  // End gables are closed. Omit the rectangular roof box from all pitched roofs.
  const edge=side*(A-e)
  quad('roof',at(edge,-B,L),at(edge,B,L),at(edge,0,L+rise),at(edge,0,L+rise),commercial?0xac8056:0xccbeaa)
  let slope=side===1?1:-1
  quad('roof',at(-A*slope,B*side,L),at(A*slope,B*side,L),at(A*slope,0,L+rise),at(-A*slope,0,L+rise),roof)
  if(commercial){
   strip(0,B*side,H-.14,2*A,.095,.11,light,'frontGlow')
   for(let t of [-1,1]){
    const s=A*side
    quad('frontGlow',at(s,B*t,L-.057),at(s,0,L+rise-.057),at(s,0,L+rise+.057),at(s,B*t,L+.057),light)
   }
   for(let j=-3;j<=3;j++){
    const h=rise*(1-Math.abs(j)/4)
    strip(edge+.05*side,j*B/4,L+h/2,.14,h,.17,beam)
   }
  }
 }
 strip(0,0,L+rise,2*A+.07,commercial?.21:.13,commercial?.31:.21,commercial?0x56565b:roof)
}
// Dark pitched commercial roofs and layered eaves south and east of Wanda.
export function gallery(x,z,u,v,a,d,H){
 const angle=a+PI
 function bar(s,t,y,w,h,b,c,m='build'){
  const [X,Z]=move((x+u)/2,(z+v)/2,angle,s,t);box(X,y,Z,w,h,b,c,angle,m)
 }
 const base=4.16
 wall('shopGlass',...move((x+u)/2,(z+v)/2,angle,0,.26),angle,d,base,H-base-.21,0xffffff,[0,.02,d/19,.25*Math.max(1,Math.round((H-base)/3.08))])
 for(let y=base+.17;y<H-.6;y+=3.08){
  bar(0,.48,y,d+1.35,.28,1.55,0x514940)
  bar(0,1.26,y+.07,d+1.4,.065,.07,0xffca75,'frontGlow')
 }
 let n=Math.ceil(d/3.1)
 for(let j=0;j<=n;j++)bar(d*(j/n-.5),.47,(H+4)/2,.19,H-4,.36,0x87583f)
}
export function towerFace(x,z,u,v,a,d,H){
 const ang=a+PI
 function bar(t,f,y,w,h,b,c,mat='build'){
  let [X,Z]=move((x+u)/2,(z+v)/2,ang,t,f)
  box(X,y,Z,w,h,b,c,ang,mat)
 }
 const width=min(3.15,d*.095)
 for(let side of [-1,1]){
  bar(side*(d/2-width/2),.21,(H+4)/2,width,H-4,.52,0xc0b29e)
  bar(side*(d/2-width),.53,(H+4)/2,.22,H-3.92,.32,0x675f55)
  if(d>24){
   bar(side*d*.207,.45,(H+4)/2,1.1,H-4,.97,0xddcdb7)
   bar(side*d*.207,.46,H+.49,3.4,1.14,1.06,0xcebaa0,'roof')
  }
 }
 bar(0,.1,H-.9,d+.6,.49,1.21,0xb4a692)
}

// An openwork, flower-shaped light on the corner of the Lihuali forecourt.
// Approximate relative position from the southwest aerial view.
export function flowerLight(x,z){
 const dark=0x364044,edge=0x775239,glow=0xffd98c
 const point=(a,r,y)=>[x+r*cos(a),y,z+r*sin(a)]
 const segment=(u,v,t,c=dark,m='build')=>pole(...u,...v,t,c,5,t,m)
 for(let i=0;i<12;i++){
  const a=i*PI/6,b=a+PI/6
  const rim=(r,y,w)=>quad('build',point(a,r,y),point(b,r,y),point(b,w,y+.24),point(a,w,y+.24),edge)
  rim(1.28,.01,1.18);rim(1.18,.25,.58)
  segment(point(a,1.06,.43),point(a,.33,4.75),.084)
  segment(point(a,.33,4.75),point(b,1.42,7.8),.08)
  if(i%2===0)segment(point(a,.94,.56),point(a,.29,4.6),.042,glow,'frontGlow')
  const p=point(b,1.42,7.8)
  for(let j=0;j<3;j++){
   const t=b+(j-1)*PI/18
   const v=point(t,3.36,9.16+.24*cos(i*2))
   segment(p,v,.071);segment(point(a,1.42,7.8),v,.045,edge)
   for(let k of [-1,1]){
    const angle=t+k*PI/72,r=4.54+.29*sin(i+j*5+k)
    const top=point(angle,r,10.19+.47*sin(t*3+.82*k))
    segment(v,top,.049)
    segment(v,point(angle,r-.46,top[1]-.14),.028,glow,'frontGlow')
    segment(top,point(angle,r,top[1]+.085),.177,k>0?0xfff3da:0xf7d18a,'frontGlow')
    segment(point(angle,r-.58,top[1]-.58),point(angle,r-.51,top[1]-.35),.11,i%3?0x668a7c:0x497578)
   }
  }
  segment(point(a,1.4,7.63),point(b,1.4,7.63),.076,0xbfeac7,'frontGlow')
  segment(point(a,1.34,7.32),point(b,1.34,7.32),.052,glow,'frontGlow')
 }
 pole(x,.14,z,x,7.56,z,.33,edge,12,.26,'build')
}
