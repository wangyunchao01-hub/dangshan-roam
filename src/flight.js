// Three textures stay on the LED panel. Only the clock changes during flight.
import * as T from 'three'
import {tex} from './geom.js'
export const slogan='砀山人会飞'
const W=1200,H=560
function sky(c){
 const bg=c.createLinearGradient(0,0,0,H)
 bg.addColorStop(0,'#07102c');bg.addColorStop(.45,'#102961')
 bg.addColorStop(.77,'#086692');bg.addColorStop(1,'#68ccc8')
 c.fillStyle=bg;c.fillRect(0,0,W,H)
 const glow=c.createRadialGradient(640,368,18,640,368,520)
 glow.addColorStop(0,'#3ae6ff88');glow.addColorStop(1,'#1873ff00')
 c.fillStyle=glow;c.fillRect(0,0,W,H)
 // Cloud banks around the bottom, clear of the headline.
 for(const [y,color] of [[476,'#46c6df'],[507,'#92f0ec'],[539,'#f4f6d3']]){
  c.fillStyle=color
  for(let i=0;i<19;i++){
   const x=i*70
   c.beginPath();c.arc(x,y+20*Math.sin(i*4+y)-Math.max(0,140-Math.min(x,W-x))*.74,60+15*Math.cos(i*3+y),0,Math.PI*2);c.fill()
  }
  c.fillRect(0,y,W,H-y)
 }
 c.textBaseline='middle';c.textAlign='center';c.lineJoin='round'
 c.font='900 193px "PingFang SC","Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 const gold=c.createLinearGradient(0,55,0,208)
 gold.addColorStop(0,'#fffdf1');gold.addColorStop(.53,'#fff3b8');gold.addColorStop(1,'#ffbc40')
 c.save();c.transform(1,0,-.09,1,12,-5)
 Array.from(slogan).forEach((v,i)=>{
  const x=600+(i-2)*210
  for(const [y,s,l] of [[139,'#05092b',22],[137,'#b45317',10],[126,gold,5]]){
   c.lineWidth=l;c.strokeStyle=s;c.fillStyle=s;c.strokeText(v,x,y);c.fillText(v,x,y)
  }
 })
 c.restore()
}
function stars(c){
 for(let i=0;i<60;i++){
  const x=(i*347+32)%W,y=245+(i*83)%185
  const l=25+(i*43)%150
  c.fillStyle=['#62def980','#c5fff886','#ffe48a9e'][i%3]
  for(const u of [x,x-W]){
   c.beginPath();c.moveTo(u,y);c.lineTo(u+l,y-10);c.lineTo(u+l,y-6);c.fill()
  }
 }
 for(let i=0;i<12;i++){
  const x=(i*499+43)%W,y=251+(i*71)%154,r=i%3===0?14:8
  c.fillStyle=i%2?'#ffe6a1':'white'
  c.beginPath()
  for(let k=0;k<8;k++){
   let a=k*Math.PI/4,v=k%2?r*.26:r
   c.lineTo(x+v*Math.cos(a),y+1.23*v*Math.sin(a))
  }
  c.closePath();c.fill()
 }
}
function pilot(c){
 const ink='#071739',jade='#00cbb2',sun='#ffae20',snow='#fff9de',navy='#123d6d'
 c.lineJoin='round';c.lineCap='round'
 function shape(d,col,l=6,edge=ink){
  const p=new Path2D(d)
  if(col){c.fillStyle=col;c.fill(p)}
  if(l){c.lineWidth=l;c.strokeStyle=edge;c.stroke(p)}
 }
 function oval(x,y,w,h,color,rot=0){
  c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,rot,0,2*Math.PI);c.fill()
 }
 // Two kicking boots, a bent trailing arm and a foreshortened leading fist.
 shape('M526 337 Q480 350 442 363 L373 343 L321 361 L356 379 L388 374 L454 411 Q509 402 572 366 Z',navy)
 shape('M400 352 L363 340 L308 357 Q304 366 357 383 L374 374 L390 382 Z',sun)
 shape('M544 317 L425 323 L332 309 L304 317 L259 311 Q239 329 302 352 L414 364 L533 375 Q584 373 589 341 Z',jade)
 shape('M358 333 L501 351 L551 339 L527 372 L398 356 L350 350Z',navy,0)
 shape('M367 315 L325 304 L312 310 L256 303 Q229 312 257 330 L315 353 L360 356 Z',sun)
 shape('M254 313 L311 324 L361 317',null,6,snow)
 shape('M628 296 Q674 303 702 302 L810 282 L889 275 L902 316 L813 329 L734 334 Q668 359 625 348 Z',jade)
 shape('M736 325 L895 294 L894 314 L743 336Z',navy,0)
 shape('M803 282 L875 270 L891 315 L815 327 Z',snow)
 shape('M869 274 L892 254 Q929 249 949 259 L961 282 L951 310 L900 319 L881 307 Z',sun)
 shape('M879 273 L902 264 L949 265 M898 269 L906 290 L934 291',null,6,'#fff6be')
 shape('M533 318 Q582 291 635 286 Q699 290 683 336 Q671 372 563 378 L523 359Z',jade)
 shape('M537 345 Q616 362 676 330 Q676 364 560 377 L533 366Z',navy,0)
 shape('M527 316 L559 307 L576 375 L543 378Z',sun)
 shape('M618 317 Q587 315 564 334 L516 349 L484 371 L499 389 L556 376 L619 364 Q652 342 618 317Z',snow)
 shape('M522 345 L550 381 L511 397 L478 389 L469 369 L492 350Z',sun)
 shape('M632 290 L662 268 L691 297 L707 327 L657 332 Z','#e77821')
 // Windswept hair, visor, ear guard and smile.
 shape('M666 265 Q684 225 736 240 L759 260 L754 283 L762 297 L752 302 Q748 329 718 328 Q681 327 665 306Z','#ffb574')
 shape('M664 295 Q637 291 623 266 L644 264 L616 238 Q657 251 675 237 L658 221 Q688 224 708 232 Q747 219 766 254 L744 257 L725 248 Q711 269 680 270 L679 295Z',ink,4)
 shape('M642 251 Q673 264 704 243 L680 247Z','#3476a3',0)
 shape('M677 274 Q729 257 757 264 L755 282 Q734 302 713 291 L681 295Z','#40e7e5',5)
 shape('M718 270 L734 268 L720 286 L709 286Z',snow,0)
 shape('M727 309 Q737 315 747 305',null,4)
 oval(674,288,22,22,ink);oval(674,288,16,16,sun);oval(674,288,8,8,snow)
 // Golden scarf and flower clasp.
 shape('M669 314 Q618 301 587 312 L602 286 Q523 279 448 302 Q389 314 288 268 L355 275 L318 244 Q391 275 452 261 Q560 224 671 294 Z','#ff781a')
 shape('M660 293 Q570 250 488 279 Q401 306 333 267 Q409 281 482 259 Q565 234 660 293Z','#ffdb39',0)
 shape('M628 305 Q662 302 679 327 L651 344 L619 319 Z',sun)
 oval(633,330,30,30,ink);oval(633,330,26,26,'#066962')
 for(let j=0;j<5;j++){
  const a=2*Math.PI*j/5
  oval(633+13*Math.sin(a),330-13*Math.cos(a),8,12,snow,a)
 }
 oval(633,330,7,7,sun)
}
export function flightPanel(){
 const time={value:0},starsMap=tex(W,H,stars,false),flyer=tex(W,H,pilot,false)
 starsMap.wrapS=T.RepeatWrapping
 const material=new T.MeshBasicMaterial({map:tex(W,H,sky,false),side:T.DoubleSide,toneMapped:false})
 material.name=slogan
 material.userData.flightTime=time
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{flightTime:time,wind:{value:starsMap},flyer:{value:flyer}})
  shader.fragmentShader='uniform float flightTime; uniform sampler2D wind,flyer;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
   #include <map_fragment>
   float t=flightTime;
   vec4 streak=texture2D(wind,vMapUv+vec2(t*.52,0.));
   diffuseColor.rgb=mix(diffuseColor.rgb,streak.rgb,streak.a);
   vec2 uvFly=vMapUv-vec2(.081*sin(t*1.45),.016*sin(2.9*t+.36)-.038);
   float flutter=(1.-smoothstep(.26,.54,uvFly.x))*smoothstep(.45,.49,uvFly.y);
   uvFly.y+=.015*sin(22.*uvFly.x+t*6.)*flutter;
   vec4 hero=texture2D(flyer,uvFly);
   diffuseColor.rgb=mix(diffuseColor.rgb,hero.rgb,hero.a);
  `)
 }
 return material
}
