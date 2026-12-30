// 隅子口西北角。参考高德 B0FFGDANHO 商户相册中的旧外观。
// 门面、行名、楼层与排窗为历史示意。海报和招牌均在本地绘制。
import * as T from 'three'
import {tex,box,wall,panel,poly,move,atan2,hypot,PI,cos,sin} from './geom.js'

const W=1536,H=1024,white=0xffffff,cream=0xecdfbf,stone=0xe5e3d9
const metal=0x555c5f,ink=0x273845,red=0xbb2132,light=0xfff2ca
const roof=19.58,corner=-26,R=11
const uv=(x,y,w,h)=>[(x+1)/W,1-(y+h-1)/H,(x+w-1)/W,1-(y+1)/H]
const crown=uv(0,0,1260,174),bank=uv(0,180,1260,143),poster=uv(0,332,1080,336)
const ads=[uv(1092,332,166,336),uv(1266,332,166,336)]
const store=uv(0,684,656,334),mall=uv(672,684,720,110),doors=uv(672,805,720,209)
const glass=uv(1274,0,256,318)
const title='好又多购物中心'

function artwork(g){
 const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)}
 const oval=(x,y,w,h,a,c)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,PI*2);g.fill()}
 const print=(s,x,y,h,w,color,outline=0)=>{
  g.font='900 '+h+'px "PingFang SC","Microsoft YaHei",sans-serif'
  g.textBaseline='middle';g.textAlign='center';g.fillStyle=color
  if(outline){g.strokeStyle=color;g.lineWidth=outline;g.strokeText(s,x,y,w)}
  g.fillText(s,x,y,w)
 }
 // One line of free-standing characters bends along the roof rail.
 for(let j=0;j<title.length;j++){
  let x=90+180*j
  print(title[j],x+3,95,151,161,'#771921',5)
  print(title[j],x,90,151,161,'#e32327',4)
 }
 fill(0,180,1260,143,'#faf9ec')
 fill(0,180,1260,10,'#138577');fill(0,302,1260,21,'#007765')
 print('中 国 农 业 银 行',630,248,97,805,'#006c61',2)
 for(let x of [24,1094])fill(x,244,142,6,'#007969')
 const blue=g.createLinearGradient(0,0,0,318)
 blue.addColorStop(0,'#123450');blue.addColorStop(.36,'#34729e')
 blue.addColorStop(.58,'#82b3d1');blue.addColorStop(1,'#20405d')
 fill(1274,0,256,318,blue)
 for(let j=0;j<6;j++)fill(1276,2+j*53,252,2,'#16324a')
 for(let x of [1278,1402,1524])fill(x,0,5,318,'#274762')
 for(let i=0;i<5;i++)fill(1364+i*13,54,6,48,'#5597b440')
 // Produce-themed advertising, independent of a particular sale or date.
 const bg=g.createLinearGradient(0,330,1080,663)
 bg.addColorStop(0,'#b10a1c');bg.addColorStop(.52,'#e82f23');bg.addColorStop(1,'#9d111a')
 fill(0,332,1080,336,bg)
 g.save();g.beginPath();g.rect(0,332,1080,336);g.clip()
 for(let n=0;n<8;n++)oval(190+n*120,699,371,48,-.25,'#ffe04f28')
 for(let side of [-1,1]){
  g.save();g.translate(side<0?0:1080,332);g.scale(-side,1)
  for(let j=0;j<16;j++)oval(23+(j*41)%132,17+(j*37)%150,4+j%3,4+j%3,0,'#ffeb80')
  for(let [x,y,r,c] of [[12,171,77,'#ffdc52'],[105,254,66,'#ff9822'],[16,312,62,'#e84823'],[168,315,49,'#ffd951']]){
   let f=g.createRadialGradient(x-r*.4,y-r*.35,1,x,y,r)
   f.addColorStop(0,'#ffefa3');f.addColorStop(.63,c);f.addColorStop(1,'#b13818')
   oval(x,y,r,r,0,f);oval(x-r*.13,y-r,r*.52,r*.16,.56,'#489949')
   oval(x+r*.25,y-r*1.1,r*.45,r*.16,-.34,'#a0c65c')
   oval(x-r*.45,y-r*.36,r*.23,r*.11,-.63,'#ffffff85')
  }
  g.restore()
 }
 print('鲜 果    ·    蔬 菜    ·    日 用 百 货',540,396,33,580,'#ffe197')
 print(title,544,514,112,799,'#87180e',6);print(title,540,505,112,799,'#fff8dd',4)
 fill(291,586,498,2,'#ffeaae');print('好 物 到 家    每 日 新 鲜',540,618,35,472,'#fff6c8')
 g.restore()
 for(let j=0;j<2;j++){
  let x=1092+174*j
  fill(x,332,166,336,j?'#25736a':'#de7d23')
  fill(x+9,343,148,2,'#fff6c8')
  let s=j?'日用百货':'生鲜果蔬'
  for(let l=0;l<4;l++)print(s[l],x+83,388+l*69,58,94,'#fff9dc')
  fill(x+9,655,148,2,'#fff6c8')
 }
 // Merchandising behind the shopfront windows.
 const shaded=g.createLinearGradient(0,684,0,1018)
 shaded.addColorStop(0,'#2c3742');shaded.addColorStop(.4,'#ab8860');shaded.addColorStop(1,'#31404a')
 fill(0,684,656,334,shaded)
 for(let i=0;i<4;i++){
  fill(i*164+18,715,119,5,'#fff4cf')
  for(let j=0;j<4;j++){
   let y=828+41*j
   fill(i*164+9,y,146,5,'#413733')
   for(let k=0;k<9;k++){
    let h=15+(i*29+j*41+k*7)%20
    fill(i*164+11+16*k,y-h,14,h,['#b65a47','#779281','#c5a124','#cebb93'][(i*3+j+k)%4])
   }
  }
  fill(i*164,684,6,334,'#162e3e');fill(i*164+6,684,2,334,'#b8d3d1')
 }
 fill(0,684,656,334,'#1e416b71');fill(0,758,656,7,'#29383e');fill(0,988,656,30,'#273438')
 fill(672,684,720,110,'#b81721');print(title,1032,743,80,630,'#fff8cd',1)
 fill(672,805,720,209,'#1c3647')
 for(let j=0;j<8;j++){
  let x=672+j*90
  fill(x+3,810,81,194,j%2?'#365166':'#486378')
  fill(x+3,855,81,4,'#203749');fill(x+3,926,81,8,'#ccad77')
  fill(x+3,819,81,23,'#dbe8e61e')
 }
}
export function haoMaterials(){
 const map=tex(W,H,artwork,false)
 return {haoAtlas:new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
  emissive:0xffffff,emissiveMap:map,emissiveIntensity:.19,alphaTest:.42})}
}

// Local +u is right when seen from the pavement. +v is toward the viewer.
function frame(x,z,a){
 const bar=(u,v,y,w,h,d,c,m='build')=>{
  const [X,Z]=move(x,z,a,u,v)
  box(X,y,Z,w,h,d,c,a,m)
 }
 const face=(u,v,y,w,h,coords,m='haoAtlas',color=white)=>{
  wall(m,...move(x,z,a,u,v),a,w,y,h,color,coords)
 }
 return {bar,face}
}
function wing(x,z,a,L,south){
 const {bar,face}=frame(x,z,a)
 bar(0,-.22,9.71,L,19.74,.44,cream)
 bar(0,.03,.24,L,.48,.14,0x807b74)
 // The two rows of recessed windows above the billboards are the upper storeys.
 const bays=Math.max(3,Math.round((L-1.4)/3.44)),w=(L-1.4)/bays
 for(let y of [13.68,16.45]){
  bar(0,.04,y+1.04,L-1.24,2.19,.14,metal)
  for(let j=0;j<bays;j++){
   const t=(j+.5-bays/2)*w
   face(t,.125,y+.11,w-.35,1.87,uv(1274,52*(j%3),256,110),'haoAtlas',j%4?0xc1c0ad:0xf0d6b6)
   bar(t-w/2,.17,y+1.04,.39,2.19,.26,cream)
   bar(t,.15,y+1.02,.075,1.95,.09,0xebe5d7,'detail')
  }
  bar((L-1.4)/2,.17,y+1.04,.39,2.19,.26,cream)
  bar(0,.19,y-.06,L,.17,.36,0xffedc8)
 }
 for(let y of [13.1,19.02,19.45])bar(0,.15,y,L,.18,.37,0xf8efe4)
 // The east panel carries only the name, sized to fit the much shorter wing.
 const wPoster=south?29.3:L-1.55
 bar(0,.21,8.75,wPoster+.52,8.63,.39,metal)
 if(south){
  face(0,.44,4.57,wPoster,8.35,poster)
  for(const side of [-1,1]){
   let t=side*(L/2-4.13)
   bar(t,.23,8.71,5.72,8.57,.37,stone)
   face(t,.435,4.59,5.43,8.25,ads[side<0?0:1])
  }
 }else{
  for(let j=0;j<4;j++)face((j-1.5)*wPoster/4,.43,4.58,wPoster/4,8.23,glass)
  bar(0,.47,8.81,wPoster,.21,.18,metal)
  bar(0,.51,9.11,wPoster,2.85,.17,red)
  face(0,.62,7.76,wPoster,2.70,mall)
 }
 const n=south?9:5,q=L/n
 for(let j=0;j<n;j++){
  let t=(j+.5-n/2)*q,main=south&&Math.abs(t)<q*1.1
  if(!main){
   face(t,.11,.23,q-.17,3,store)
   bar(t,.22,3.72,q-.13,.91,.43,j%3===0?0x496a67:0x885239)
   for(let k=0;k<3;k++)bar(t,.45,3.55+k*.18,q-.33,.04,.05,0xcbb491,'detail')
  }
  bar(t-q*.5,.15,2.11,.28,4.23,.4,stone)
 }
 bar(0,.41,4.31,L,.24,.82,stone)
 if(south){
  const entrance=q*3-.18
  face(0,.37,.19,entrance,3.19,doors)
  for(let j=-4;j<=4;j++)bar(j*entrance/8,.43,1.77,.099,3.18,.12,metal)
  for(let j of [-3,-1,1,3])bar((j+.09)*entrance/8,.55,1.37,.043,.86,.081,light,'detail')
  bar(0,.9,3.23,entrance+.37,.18,1.83,metal)
  bar(0,1.77,3.75,entrance+.36,1.07,.23,red)
  face(0,1.904,3.26,7.72,1.01,mall)
  bar(0,1.82,3.21,entrance+.37,.065,.13,light,'frontGlow')
  for(let side of [-1,1])bar(side*entrance*.5,1.21,1.65,.33,3.19,.39,stone)
 }
}

// Six tall blue strips and six independent square windows on the quarter cylinder.
function drum(){
 const A=PI/2
 const at=(a,r)=>[corner+r*cos(a),corner+r*sin(a)]
 function wrap(y,h,r,c,m='build',coords=[0,0,1,1],start=0,end=A,n=36){
  const [u,b,v,t]=coords
  for(let j=0;j<n;j++){
   const f=j/n,F=(j+1)/n
   panel(m,...at(end+(start-end)*f,r),...at(end+(start-end)*F,r),y,h,c,[u+(v-u)*f,b,u+(v-u)*F,t])
  }
 }
 const band=(r,y,d,h,c,n=24,m='build')=>{
  for(let j=0;j<n;j++){
   const a=A*(j+.5)/n,[x,z]=at(a,r)
   box(x,y,z,2*(r+d/2)*Math.tan(A/(2*n))+.008,h,d,c,a-A,m)
  }
 }
 wrap(-.14,roof+.14,R,stone)
 wrap(.06,3.17,11.03,white,'haoAtlas',doors)
 for(let j=0;j<=12;j++){
  const a=A*j/12,{bar}=frame(...at(a,R),a-A)
  bar(0,.14,1.62,j%3?.102:.25,3.24,.21,j%3?metal:stone)
  if(j>0&&j%3===0)bar(.27,.18,1.42,.06,.68,.16,light,'detail')
 }
 band(11.26,3.87,.58,1.47,0x197669)
 wrap(3.16,1.4,11.61,white,'haoAtlas',bank)
 band(11.34,4.69,.76,.19,0xe3e4dc)
 band(11.33,3.11,.78,.11,metal)
 for(let i=0;i<14;i++)wrap(5.13+i*.997,.018,11.016,0xb8b8b2)
 for(let j=0;j<6;j++){
  let a=A*(j+.5)/6,{bar,face}=frame(...at(a,R),a-A)
  bar(0,.03,10.11,1.71,10.16,.12,ink)
  face(0,.112,5.12,1.53,9.97,glass)
  for(let k=1;k<6;k++)bar(0,.18,5.12+1.66*k,1.59,.048,.09,metal,'detail')
  for(let side of [-1,1]){
   bar(side*.88,.125,10.13,.135,10.39,.30,0xf2eee3)
   bar(side*.72,.17,10.13,.047,10.1,.085,metal,'detail')
  }
  bar(0,.13,5.07,1.86,.14,.35,0xb8bab8)
  bar(0,.03,17.29,1.72,1.86,.12,ink)
  face(0,.12,16.44,1.54,1.69,uv(1274,52,256,104))
  bar(0,.08,16.32,1.89,.12,.39,0xb5bbb9)
 }
 for(let y of [15.56,19.02,19.45])band(11.06,y,.45,.18,0xf8f2e9)
 // A slatted crown with a visible gap behind each cut-out letter.
 for(let j=0;j<=49;j++){
  let a=j*A/49,[x,z]=at(a,10.62)
  box(x,20.45,z,.071,1.95,.119,0x958d7e,a-A,'roof')
 }
 for(let y of [19.77,21.28])band(10.64,y,.15,.082,metal,18,'roof')
 wrap(19.71,2.06,11.09,white,'haoAtlas',crown,0,A,42)
}

export function hao(p){
 poly('roof',[p],roof,0xc0b8a9)
 // North and west follow the supplied footprint, including any adjustments
 // to the rear setback. The sales floors occupy the south and east wings.
 const west=Math.min(...p.map(v=>v[0])),north=Math.min(...p.map(v=>v[1]))
 wing((west+corner)/2,-15,0,corner-west,true)
 wing(-15,(north+corner)/2,-PI/2,corner-north,false)
 drum()
 for(let j=0;j<p.length;j++){
  const [x,z]=p[j],[u,v]=p[(j+1)%p.length]
  if((x===-15&&u===-15)||(z===-15&&v===-15)||Math.min(x,u)>=corner&&Math.min(z,v)>=corner)continue
  let L=hypot(u-x,v-z)
  if(L<.01)continue
  const {bar,face}=frame((x+u)/2,(z+v)/2,atan2(v-z,u-x)+PI)
  bar(0,-.15,roof/2-.04,L,roof+.08,.3,cream)
  face(0,.025,4.3,L,15.02,[0,0,L/15.5,1.25],'facade',cream)
  bar(0,-.09,roof,L,.31,.39,stone,'roof')
  if(L>9)bar(0,.03,1.62,3,3.21,.12,0x817a70)
 }
 // Low roof plant set back from both street elevations.
 const cx=(west+corner)/2,cz=(north+corner)/2
 box(cx,roof+.59,cz,7,1.18,4.7,0xcac6b4,0,'roof')
 box(cx,roof+1.21,cz,7.3,.15,5,0xe5e2d4,0,'roof')
 for(let j=-2;j<=2;j++){
  const x=cx+j*3.55
  box(x,roof+.31,cz+7.03,2.68,.62,2.18,0xe2dfd3,0,'roof')
  for(let k=0;k<5;k++)box(x,roof+.64,cz+6.35+.34*k,2.19,.054,.215,metal,0,'roof')
 }
}
