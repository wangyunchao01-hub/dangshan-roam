import {campusBlocks} from './urban.js'
import {fences} from './school-links.js'
import {paifang,westGate,paifangMaterials} from './paifang.js'
import {cage} from './pitch.js'
import park from './parks.json'
import lanes from './lanes.json'
import {lights} from './environment.js'
import * as T from 'three'
import district from './district.json'
import survey from './survey.json'
import city from './data.json'
import {separate,tex,box,pole,wall,poly,patch,eachLine,move,PI,atan2,cos,sin,hypot,clamp} from './geom.js'
import {pavilion,pavilionMaterials} from './pavilion.js'
import {quarter,quarterMaterials} from './oldquarter.js'
import {outerBuilding,outerMaterials} from './outerbuild.js'

const signs=['梨都路','红山路','东升路','道北路','芒砀北路','砀山古城','健康路','振兴路','振兴商业街','人民东路','人民西路','宴嬉路','内环路','古黄路','芒砀南路','梨王阁','东南内环路']
export function districtMaterials(){
 const g0=district.green
 const map=tex(270,220,(ctx,w,h)=>{
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   let v=clamp((g0[j][i]-28)/138),l=(i*751+j*3659)%15
   ctx.fillStyle='rgb('+[179-75*v+l,174-33*v+l,162-87*v+l].map(Math.floor).join(',')+')'
   ctx.fillRect(i,j,1,1)
  }
 },false)
 const signsTex=tex(1024,2048,(g,w,h)=>{
  for(let i=0;i<signs.length;i++){
   g.save();g.translate(i%2*512,Math.floor(i/2)*128)
   g.fillStyle=[5,15].includes(i)?'#87422e':'#08689c';g.fillRect(0,0,512,128)
   g.strokeStyle='#e9f2ee';g.lineWidth=3;g.strokeRect(8,8,496,112)
   g.fillStyle='#fff';g.font='bold 63px PingFang SC';g.textBaseline='middle';g.textAlign='center'
   g.fillText(signs[i].split('').join(' '),256,67,433);g.restore()
  }
 },false)
 const base={side:T.DoubleSide,vertexColors:true}
 return { ...outerMaterials(),...quarterMaterials(),...pavilionMaterials(),...paifangMaterials(),
  districtLand:new T.MeshLambertMaterial({...base,map}),
  lampPost:new T.MeshLambertMaterial(base),
  board:new T.MeshLambertMaterial({...base,map:signsTex,emissiveMap:signsTex,emissive:0xffffff,emissiveIntensity:.26})}
}
export function terrain(){
 // Plane y=-1.21 forms the river and creek, with a sliver of retaining wall on both sides.
 poly('beyond',[[[-14500,-14500],[14500,-14500],[14500,14500],[-14500,14500]],district.bounds],-.13,0xffffff)
 poly('districtLand',[district.bounds,city.river,...district.creek],-.033,0xffffff,1,(x,z)=>[(x+1500)/2700,1-(z+1200)/2200])
 for(const rings of district.plaza)poly('paving',rings,.025,0xeee2cf,5.4)
 for(let q of district.creek)eachLine(q,(x,z,u,v,a,d)=>box((x+u)/2,-.85,(z+v)/2,d+.02,1.71,.27,0x8d8e7b,a,'build'))
 for(let line of [...park.far,...district.canal])eachLine(line,(x,z,u,v,a,d)=>{
  box((x+u)/2,-.78,(z+v)/2,d+.07,1.6,.39,0x877e70,a,'build')
  box((x+u)/2,.15,(z+v)/2,d+.07,.32,.47,0xaba398,a,'build')
  box((x+u)/2,.83,(z+v)/2,d+.07,.096,.137,0x6b5542,a,'lampPost')
  for(let j=0;j<d;j+=3.7){
   let [m,n]=move(x,z,a,j)
   box(m,.548,n,.18,.84,.18,0xc4b8a3,a,'lampPost')
  }
 },false)
 for(const line of fences.city)eachLine(line,(x,z,u,v,a,d)=>{
  box((x+u)/2,.274,(z+v)/2,d+.28,.64,.35,0x9c9b90,a,'build')
  box((x+u)/2,.628,(z+v)/2,d+.28,.106,.38,0xd3cfbf,a,'build')
  for(let t=1;t<d;t+=6){
   let [p,q]=move(x,z,a,t)
   box(p,.616,q,.91,.126,.415,0xf8ae45,a,'lampPost')
  }
 },false)
 for(const [type,p]of [...district.paint,...lanes.paint])eachLine(p,(x,z,u,v,a,d)=>patch('paint',(x+u)/2,.009,(z+v)/2,d+.02,.16,a,type?0xf1b835:0xedf1ed),false)
 for(const [x,z,a,w]of [...district.cross,...lanes.cross])for(let k=.8-w*.5;k<.5*w-.4;k+=.88){
  let [m,n]=move(x,z,a,0,k);patch('paint',m,.011,n,3.1,.445,a,0xf5eee1)
 }
 cage(district.field)
}
export function suburbs(){
 separate('NorthGate',()=>paifang(...district.gate))
 westGate(...district.gateWest)
 // Carry the stone paving across the entrance to the pedestrian street.
 patch('paving',-60.2,.035,-616,46.2,13.5,0,0xeee2cf,[0,0,8.25,2.41])
 for(let [i,[p,f,style,meta]]of district.bld.entries()){
  if(campusBlocks.has(i))continue
  if(style==='pavilion')separate('Liwang',()=>pavilion(...meta))
  else if(style==='old')quarter(...meta,f,i)
  else {
   const fit=survey.ziwei.blocks[survey.info[city.bld.length+i][0]]
   const ring=fit?p.slice(fit.start).concat(p.slice(0,fit.start)):p
   outerBuilding(ring,f,style,i,meta,fit)
  }
 }
 // A restrained streetlight and projecting street-name board at each main junction.
 let used=new Set()
 let boards=[[0,124,-1076],[0,561,-972],[1,-1149,-19],[2,932,126],[3,11,798],[4,-25,-688],[5,-24,-603],[6,-818,534],[7,-1193,526],[8,-960,611],[9,758,81],[10,-777,-2],[11,-581,-525],[12,-770,126],[13,560,-760],[14,11,680],[15,-25,-550],[16,538,461],[16,12,578],[16,721,232]]
 for(const [j,X,Z] of boards){
  let i=-1,dist=100
  for(let [k,[x,z]]of lights.entries()){
   let D=hypot(X-x,Z-z)
   if(D<dist&&!used.has(k)){dist=D;i=k}
  }
  if(i<0||dist>54)continue
  used.add(i)
  const [x,z,a]=lights[i],b=a+PI/2,l=(j%2)*.5,t=1-Math.floor(j/2)/16
  box(x,3.93,z,3.55,.956,.093,0xd0d6c6,b,'lampPost')
  for(let s of [-1,1]){
   const [u,v]=move(x,z,b,0,s*.057)
   wall('board',u,v,s>0?b:b+PI,3.49,3.49,.875,0xffffff,[l+.002,t-.0615,l+.498,t-.002])
  }
 }
 // Stone-footed timber lamp standards on the pedestrian edges of the old quarter.
 for(const [x,z,a]of district.lanterns){
  box(x,.38,z,.48,.57,.48,0xaba59c,a,'lampPost')
  box(x,2.36,z,.165,3.61,.165,0x582d20,a,'lampPost')
  box(x,3.89,z,1.95,.11,.15,0x673526,a,'lampPost')
  box(x,4.1,z,.29,.18,.29,0xc29449,a,'lampPost')
  for(let d of [-.69,.69]){
   const [u,v]=move(x,z,a,d)
   box(u,3.684,v,.049,.34,.049,0x613421,a,'lampPost')
   box(u,3.005,v,.058,.39,.058,0xeaac40,a,'qLight')
   for(let [bottom,top,r,t,mat,color] of [[3.1,3.21,.14,.235,'qLight',0xcc3418],[3.21,3.48,.235,.235,'qLight',0xee4917],[3.48,3.59,.235,.14,'qLight',0xcc3418],[3.07,3.13,.14,.14,'lampPost',0xd5a151],[3.59,3.65,.14,.14,'lampPost',0xd5a151]]){
    pole(u,bottom,v,u,top,v,r,color,8,t,mat)
   }
  }
 }
 for(let [x,z,a,s]of lights){
  let b=a-s*PI/2,[u,v]=move(x,z,b,1.02),[m,n]=move(x,z,b,2)
  box(x,3.82,z,.164,7.46,.164,0x47575b,b,'lampPost')
  box(u,7.51,v,2.2,.151,.158,0x30424b,b,'lampPost')
  box(m,7.405,n,1.11,.11,.372,0xf5e7ac,b,'glow')
 }
}
