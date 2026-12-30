import * as T from 'three'
import {tex,rnd,pick,sin,cos,PI,floor} from './geom.js'
import ground from './ground.png'
function noise(ctx,w,h,str){
 let im=ctx.getImageData(0,0,w,h),p=im.data
 for(let i=0;i<p.length;i+=4){
  let v=(rnd()+rnd()+rnd()-1.5)*str
  p[i]+=v;p[i+1]+=v;p[i+2]+=v
 }
 ctx.putImageData(im,0,0)
}
const font='"PingFang SC","Microsoft YaHei",sans-serif'
const shops=['砀山酥梨','羊肉汤馆','梨城书店','金陵糕点','鲜果时光','水煎包','巷里咖啡','眼镜 · 验光','春晓花店','沐风茶社','老街面馆','山河药房','砀城车行','渔家小馆','手机维修','小满便利店','砀山梨膏','三味书屋','黄桃罐头','红炉烧饼','体育用品','乡味小厨','白石文具','喜鹊照相馆','老式馓子','生活超市','阿婆馄饨','春风裁缝铺','周记烧烤','北关酒家','文和百货','配钥匙 · 修鞋']
const signs=['万达广场','WANDA PLAZA','梨 花 里','砀山实验小学','香 港 商 城','砀山 · 梨乡','人 民 路','芒 砀 路','西河南路','育新南街','文化街','生产街','梨花里','劳动街','东河南路','步行街','治安街','北河东路','民主西街','南河西路','北关桥','南关桥','东关桥','西关桥','梨都','皖 北 · 砀 山','砀 山 书 店','文化巷','环 城 河','砀 山','北河西路','育新北街']
export function signUV(s){return rectUV(Math.max(0,signs.indexOf(s)))}
export function rectUV(i){let x=(i%4)/4,y=1-floor(i/4)/8;return [x+.001,y-.124,x+.249,y-.001]}
function signboard(ctx,s,i){
 ctx.save();ctx.translate((i%4)*512,floor(i/4)*128)
 let way=i>=6&&i<=23||i>=30
 ctx.fillStyle=way?'#126097':i==0?'#eee9dc':i==1?'#244769':i==2?'#973428':'#6c3426'
 ctx.fillRect(0,0,512,128)
 if(way){ctx.strokeStyle='white';ctx.lineWidth=4;ctx.strokeRect(5,5,502,118)}
 ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillStyle=i===0?'#c82027':i==2||!way&&i>2?'#ffe197':'#ffffff'
 ctx.font='bold '+(i==1?61:way?68:86)+'px '+font
 ctx.fillText(s,256,way?49:68,472)
 if(way){
  ctx.font='bold 22px Arial'
  ctx.fillText((['RENMIN LU','MANGDANG LU','XIHENAN LU','YUXIN NANJIE','WENHUA JIE','SHENGCHAN JIE','LIHUALI','LAODONG JIE','DONGHENAN LU','BUXING JIE','ZHIAN JIE','BEIHEDONG LU','MINZHU XIJIE','NANHEXI LU','BEIGUAN QIAO','NANGUAN QIAO','DONGGUAN QIAO','XIGUAN QIAO'][i-6]||'DANGSHAN'),256,101)
 }
 ctx.restore()
}
function storefront(ctx,s,i){
 ctx.save();ctx.translate(i%4*512,floor(i/4)*256)
 const shade=['#b42b22','#165747','#163456','#84402e','#ffcf67','#791f30','#fbebcc','#19626d'][i%8]
 ctx.fillStyle='#413637';ctx.fillRect(0,0,512,256)
 const row=i%6
 let g=ctx.createLinearGradient(0,72,0,256);g.addColorStop(0,'#1e2930');g.addColorStop(.25,'#617979');g.addColorStop(.7,'#39545b');g.addColorStop(1,'#18212c')
 ctx.fillStyle=g;ctx.fillRect(10,71,492,178)
 ctx.fillStyle='#eedbb9';ctx.fillRect(12,79,488,3)
 for(let k=0;k<3;k++){
  let x=k===0?19:k===1?292:408
  for(let j=0;j<3;j++){
   ctx.fillStyle='#a68d71';ctx.fillRect(x,142+j*31,85,3)
   for(let m=0;m<8;m++){
    ctx.fillStyle=pick(['#f4b462','#dda096','#af4637','#f6db98','#c9c9ad','#5c8877'])
    ctx.fillRect(x+11*m,142+j*31-(9+m%5),8,10)
   }
  }
 }
 if(row===0||row===3){
  let food=['#df4836','#e4be5d','#d58b39','#629458','#cb704c']
  for(let px of [14,284]){
   ctx.fillStyle='#664737';ctx.fillRect(px,103,209,141)
   for(let h=0;h<3;h++)for(let w=0;w<4;w++){
    let x=px+23+w*52,y=129+h*43
    ctx.fillStyle='#faedcd';ctx.beginPath();ctx.ellipse(x,y,19,13,0,0,PI*2);ctx.fill()
    for(let jj=0;jj<16;jj++){
     ctx.fillStyle=food[(jj+w+h)%5];ctx.beginPath();ctx.arc(x+cos(jj)*10,y+sin(jj*3)*6,4,0,2*PI);ctx.fill()
    }
   }
  }
 }else if(row===2){
  for(let x of [14,282]){
   ctx.fillStyle='#aeaaa1';ctx.fillRect(x,72,205,174)
   for(let y=79;y<246;y+=8){ctx.fillStyle='#555e61';ctx.fillRect(x,y,205,1.3);ctx.fillStyle='#dcdad2';ctx.fillRect(x,y+2,205,1.1)}
  }
 }else if(row===4||row===5){
  ctx.fillStyle=row===4?'#ae714b':'#263f44';ctx.fillRect(11,94,490,150)
  for(let x of [42,144,343,435]){
   ctx.fillStyle='#ffd896';ctx.beginPath();ctx.arc(x,109,9,0,PI*2);ctx.fill()
   ctx.fillStyle='#3e3329';ctx.fillRect(x-19,165,40,5);ctx.fillRect(x-4,165,7,65)
   for(let j=0;j<4;j++){
    ctx.fillStyle=pick(['#76a366','#8aa562','#abbe6e','#65845e']);ctx.beginPath();ctx.arc(x+j*6-11,161-j*4,9,0,2*PI);ctx.fill()
   }
   ctx.fillStyle='#c98162';ctx.fillRect(x-11,167,22,20)
  }
 }
 ctx.fillStyle='#8cbacc49';ctx.beginPath();ctx.moveTo(10,95);ctx.lineTo(498,77);ctx.lineTo(451,128);ctx.lineTo(26,159);ctx.fill()
 ctx.fillStyle='#1b3137aa';ctx.fillRect(205,78,69,167)
 ctx.fillStyle=row%3?'#f6e4bbac':'#bf412aea';ctx.fillRect(10,153,492,4)
 for(let x of [10,106,203,275,399,500]){
  ctx.fillStyle='#dedcd0';ctx.fillRect(x,74,5,174)
  ctx.fillStyle='#192f39';ctx.fillRect(x+5,74,3,174)
 }
 ctx.fillStyle='#eedcb3';ctx.fillRect(194,141,3,33);ctx.fillRect(214,141,3,33)
 ctx.fillStyle=shade;ctx.fillRect(3,2,506,66)
 ctx.fillStyle=[4,6].includes(i%8)?'#4f3026':'#fff4dc'
 ctx.font='bold 50px '+font;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(s.split('').join(' '),256,35,471)
 ctx.restore()
}
export function materials(){
 const road=tex(512,512,(g,w,h)=>{
  g.fillStyle='#636568';g.fillRect(0,0,w,h)
  for(let i=0;i<420;i++){g.fillStyle=rnd()>.5?'#ffffff04':'#00000006';g.fillRect(rnd()*512,rnd()*512,10+rnd()*44,1+rnd()*29)}
  noise(g,w,h,28)
  for(let i=0;i<2000;i++){g.fillStyle=rnd()>.4?'#30353666':'#ffeedd55';g.fillRect(rnd()*512,rnd()*512,rnd()*2,rnd()*2)}
 })
 const paving=tex(512,512,(g,w,h)=>{
  g.fillStyle='#8e8c85';g.fillRect(0,0,w,h)
  for(let x=0;x<w;x+=64)for(let y=0;y<h;y+=32){
   g.fillStyle=pick(['#d4cabb','#ccc3b8','#c2b8ae','#cbc5bc','#d3c7ba']);g.fillRect(x+1,y+1,62,30)
   g.fillStyle='#fff4';g.fillRect(x+1,y+1,1,30)
  }
  noise(g,w,h,21)
 })
 const facade=tex(1024,1024,(g,w,h)=>{
  g.fillStyle='#fffef8';g.fillRect(0,0,w,h)
  for(let y=0;y<h;y+=256)for(let x=0;x<w;x+=256){
   let i=x/256+y/64,wide=i%4===2
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,256,256);g.clip()
   let grad=g.createLinearGradient(0,0,0,250)
   grad.addColorStop(0,'#07152744');grad.addColorStop(.14,'#14172604');grad.addColorStop(1,'#24283112')
   g.fillStyle=grad;g.fillRect(0,0,256,256)
   g.fillStyle='#737577';g.fillRect(0,0,256,4);g.fillStyle='white';g.fillRect(0,5,256,6)
   for(let j=0;j<3;j++){g.fillStyle='#87858522';g.fillRect(0,30+j*83,256,1.6)}
   let l=wide?7:29,right=wide?249:208
   g.fillStyle='#414547';g.fillRect(l-5,39,right-l+11,151)
   for(let j=0;j<3;j++){
    let u=l+j*(right-l)/3,b=(right-l)/3-3
    let q=g.createLinearGradient(0,45,0,182)
    let glass=pick(['#7693a3','#527184','#9faeb2','#51677a','#7997ab'])
    q.addColorStop(0,'#243644');q.addColorStop(.2,glass);q.addColorStop(.48,glass);q.addColorStop(1,'#253848')
    g.fillStyle=q;g.fillRect(u,45,b,139)
    if(rnd()<.49){g.fillStyle=pick(['#dfd9c885','#818990bb','#e6be9b98']);g.fillRect(u,45,b*(.35+rnd()*.64),139)}
    g.fillStyle='#dcdad7';g.fillRect(u-2,44,2,141);g.fillRect(u,89,b,3)
    g.fillStyle='#fffa';g.fillRect(u,46,b,2)
   }
   g.fillStyle='#5d5d5c';g.fillRect(l-9,190,right-l+18,6)
   g.fillStyle='#dbdbd4';g.fillRect(l-9,185,right-l+18,5)
   if(!wide&&rnd()<.77){
    g.fillStyle='#676964';g.fillRect(184,164,65,42)
    g.fillStyle='#e2e2d5';g.fillRect(185,160,62,40)
    g.fillStyle='#737673';g.beginPath();g.arc(205,180,16,0,2*PI);g.fill()
    for(let j=0;j<12;j++){g.fillStyle='#bfc0b8';g.fillRect(189,165+j*2.6,33,1.2)}
   }
   if(i%3===0){g.fillStyle='#383f48';g.fillRect(12,140,232,5);for(let j=0;j<18;j++)g.fillRect(15+j*13,140,2,54)}
   g.restore()
  }
  noise(g,w,h,7)
 })
 const sh=tex(2048,2048,g=>shops.forEach((s,i)=>storefront(g,s,i)),false)
 const sg=tex(2048,1024,g=>signs.forEach((s,i)=>signboard(g,s,i)),false)
 const groundtex=new T.TextureLoader().load(ground);groundtex.colorSpace=T.SRGBColorSpace
 const ao=tex(128,128,g=>{
  let a=g.createRadialGradient(64,64,5,64,64,64);a.addColorStop(0,'#15152299');a.addColorStop(.65,'#17181e34');a.addColorStop(1,'#18181800');g.fillStyle=a;g.fillRect(0,0,128,128)
 })
 const m=(map=null,opts={})=>new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map,...opts})
 const offset={polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}
 return {solid:m(),build:m(),detail:m(),roof:m(),leaf:m(),tree:m(),ground:m(groundtex),road:m(road),paving:m(paving),facade:m(facade),shops:m(sh,{emissiveMap:sh,emissive:0xffffff,emissiveIntensity:.15}),sign:m(sg,{emissive:0xffffff,emissiveMap:sg,emissiveIntensity:.18}),paint:m(null,offset),glow:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}),ao:new T.MeshBasicMaterial({vertexColors:true,map:ao,transparent:true,depthWrite:false,side:T.DoubleSide,...offset})}
}
