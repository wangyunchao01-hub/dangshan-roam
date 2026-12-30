import {makeMarkets} from './night-market.js'
import {cityAssets} from './city-assets.js'
import {archMaterials,buildArches,cutDecks} from './arches.js'
import course from './river-course.json'
import {landscapes} from './landmark-plan.js'
import {landmarks} from './landmark-build.js'
import {buildLinks,openFootway} from './school-links.js'
import {openPitch} from './pitch.js'
import {addPilotLights} from './jt-light.js'
import {cityWide,jtPreview} from './jt-mode.js'
import {enhanceSurfaces} from './jt-surfaces.js'
import {riverCourt} from './rivercourt.js'
import survey from './survey.json'
import {discardGeometry,separate} from './geom.js'
import {outerBuilding} from './outerbuild.js'
import {swSignal} from './furniture.js'
import {goldMaterials,goldLight,goldShop,cornerBoard,winterTree,pruned} from './gold.js'

import {schools,buildSite} from './satellites.js'
import compounds from './compounds.json'
import {compoundMaterials,buildCompounds} from './compound.js'
import district from './district.json'
import {terrain,suburbs,districtMaterials} from './district.js'
import {school,schoolMaterials} from './school.js'
import {market,marketMaterials} from './market.js'
import {hao,haoMaterials} from './haoyouduo.js'
import {juran,juranMaterials} from './juran.js'
import {campus} from './campus.js'
import {slope,gallery,towerFace,flowerLight} from './roofs.js'
import {hanting,hantingMaterials} from './hanting.js'
import {furniture,roadBoards,cornerLight,trees as districtTrees,yardTrees} from './environment.js'
import {shopFront,shopMaterials} from './venues.js'
import {wanda,mallMaterials} from './wanda.js'
import * as T from 'three'
import data from './data.json'
import {begin,finish,box,panel,poly,patch,pole,quad,wall,move,eachLine,cos,sin,hypot,abs,max,min,PI,floor,pick,rnd,atan2,clamp} from './geom.js'
import {materials,signUV,rectUV} from './materials.js'
import {nearestMain as nearest} from './routes.js'
import {addTrees} from './trees.js'
import {parkMaterials,buildPark} from './parks.js'
import lanes from './lanes.json'
import park from './parks.json'

function rim(p,top,bottom,width,color,m='solid'){
 eachLine(p,(x,z,u,v,a,d)=>box((x+u)/2,(top+bottom)/2,(z+v)/2,d+.04,top-bottom,width,color,a,m))
}
function landscape(){
 let uv=(x,z)=>[x/1800+.5,.5-z/1500]
 poly('ground',[course.land,data.pond],-.022,0xffffff,1,uv)
 for(let p of data.islets)poly('ground',[p],-.04,0xc7dfa5,1,uv)
 terrain()
 rim(data.river,-.08,-1.6,1.2,0x807d65,'build')
 for(let p of [...data.islets,data.pond,course.land])rim(p,.005,-1.7,.3,0x8c8b80,'build')
 for(let rings of lanes.trunk)poly('road',rings,0,0xffffff,5.5)
 for(let rings of lanes.residential)poly('road',rings,0,0xe0eaf0,4.3)
 for(const [i,[x,z,a,w]]of compounds.gates.entries()){
  if(!compounds.built?.[i])continue
  // Light safety bands and a reflective chevron inside each opening.
  for(let side of [-1,1]){
   let [u,v]=move(x,z,a,3.8,side*.49)
   patch('paint',u,.014,v,1.41,.21,a+side*.82,0xf8ecce)
   for(let t of [-3,-.8,1.4,3.6]){
    let [p,q]=move(x,z,a,t,side*(w/2-.97))
    patch('paint',p,.013,q,1.48,.116,a,0xf7ebc1)
   }
  }
 }
 // Inner-east play space. The long green court is visible between
 // the residential towers. Paving and sports markings are illustrative.
 // A hole in the grass keeps the court visible at long camera distances.
 poly('lawn',[[[396,208],[425,208],[425,262],[396,262]],
             [[402.5,220],[402.5,250],[418.5,250],[418.5,220]]],.016,0xe8efd7,6)
 patch('solid',410.5,.022,235,16,30,0,0xa85845)
 for(let k of [-1,1]){
  patch('paint',410.5+k*7.5,.029,235,.09,28,0,0xfff7dc)
  patch('paint',410.5,.029,235+k*14,15,.09,0,0xfff7dc)
  patch('solid',410.5,.026,235+k*11.2,4.9,5.58,0,0x587e79)
  for(let j=0;j<24;j++){
   let a=PI*j/24
   patch('paint',410.5+6.75*cos(a),.03,235+k*(12.38-6.75*sin(a)),.91,.11,PI/2-k*a,0xfff7dc)
  }
 }
 patch('paint',410.5,.03,235,15,.09,0,0xfff7dc)
 riverCourt()
 // Clear courts at the school on Hongshan Road and north of Daobei Road.
 for(const [x,z] of lanes.courts)openPitch(x,z)
 buildLinks()
 for(let rings of [...openFootway(lanes.sidewalk[0]),...lanes.sidewalk.slice(1)]){
  poly('paving',rings,.126,0xffffff,5.4)
  for(let p of rings)rim(p,.135,-.042,.19,0xb8b8ad,'build')
 }
 for(let [type,p] of data.lines)eachLine(p,(x,z,u,v,a,d)=>patch('paint',(x+u)/2,.007,(z+v)/2,d+.02,type?.146:.17,a,type?0xf4b437:0xf8f5de),false)
 for(let [x,z,a,w,s] of data.cross){
  for(let off=-w/2+.61;off<w/2-.35;off+=.83){
   let [u,v]=move(x,z,a,0,off)
   patch('paint',u,.009,v,3.2,.42,a,0xf0eedf)
  }
  let [u,v]=move(x,z,a,s*2.45,-s*w/4)
  patch('paint',u,.009,v,.32,w/2-.35,a,0xf4f0de)
  if(w>15){
   for(let off of [.125,.355]){
    let [px,pz]=move(x,z,a,s*8.5,-s*w*off)
    patch('paint',px,.008,pz,3,.2,a,0xe4e3d8)
    for(let k of [-1,1]){
     let [cx,cz]=move(px,pz,a,-s*1.08,k*.28)
     patch('paint',cx,.008,cz,1.1,.195,a+k*s*.62,0xe4e3d8)
    }
   }
  }
 }
 // Parapets run continuously around the banks and along both sides of the bridges.
 for(const p of [...park.banks,data.pond])eachLine(p,(x,z,u,v,a,d)=>{
  let mid=[(x+u)/2,(z+v)/2],n=Math.ceil(d/3.7)
  box(mid[0],.13,mid[1],d,.26,.41,0xa89d8b,a)
  for(let y of [.48,.86,1.08])box(mid[0],y,mid[1],d+.1,y>1?.117:.061,y>1?.15:.078,y>1?0x92503a:0x3c514f,a)
  for(let i=0;i<n;i++){
   let [X,Z]=move(x,z,a,d*i/n)
   box(X,.64,Z,.25,1.18,.25,0xe3dccb,a)
   box(X,1.22,Z,.35,.105,.35,0xbcb29e,a,'detail')
   for(let j=1;j<=4;j++){
    let [xx,zz]=move(X,Z,a,j*d/n/5)
    box(xx,.63,zz,.041,.81,.05,0x374d50,a,'detail')
   }
  }
 },p===data.pond)
 campus()
}
function building([type,p,floors,roof,i,style,info]){
 // Keep all later random façade choices identical to the original shop.
 if(style==='gold'){goldShop(p,info);for(let j=0;j<16;j++)rnd();return}
 if(style==='school'){school(p,floors,i,info);for(let n=0;n<6;n++)rnd();return}
 if(style==='market'){market(p,floors,i,info);return}
 if(style==='hao'){hao(p);return}
 if(style==='hanting'){hanting();return}
 if(style==='juran'){juran(p);return}
 const pitch=style==='ridge'||style==='lihua',commercial=style==='lihua'
 const high=floors>=9,H=3.08*floors+1.1
 const color=pick(high?[0xe9dbc8,0xf1e5d1,0xf0ecdf,0xd6c8b5]:[0xf7f1e6,0xeadccb,0xf2e7d6,0xd5d2cb,0xe3ddd2,0xffefd6,0xd3c4b8,0xe9d3b8,0xede9df])
 const top=high?0xb3b5b4:pick({blue:[0x4e85a5,0x5c8095,0x648499],grey:[0x858384,0x999793,0x8f999b],rust:[0x9e6151,0xa87468,0x98655b],light:[0xc6c3bc,0xadaeaa]}[roof])
 poly('roof',[p],H,top)
 if(pitch)slope(info,H,top,commercial,i)
 if(style==='flat'){
  const [X,Z,q]=info
  box(X,H+.62,Z,4*q,1.24,3*q,0xb3b1a6,0,'roof')
  if(i%4===1)box(X+.56*q,H+1.385,Z,2.2*q,.29,1.6*q,0x668495,0,'roof')
 }
 if(style==='tower'){
  const [x,z,w,d,a]=info
  for(let side of [-1,1]){
   const [X,Z]=move(x,z,a,w*.23*side)
   box(X,H+1.18,Z,6.3,2.36,5.4,0xb6a78f,a,'roof')
   box(X,H+2.41,Z,6.62,.19,5.6,0x686965,a,'roof')
  }
 }
 eachLine(p,(x,z,u,v,a,d,idx)=>{
  let ang=a+PI,mx=(x+u)/2,mz=(z+v)/2
  const r=nearest(mx,mz),ox=sin(a),oz=-cos(a)
  let school=style==='school',market=style==='market'
  if(school&&d>21&&oz<-.85){
   wall('sign',mx+ox*.42,mz+oz*.42,ang,14.5,H-3.75,3.25,0xffffff,signUV('砀山实验小学'))
  }
  if(market&&d>28&&oz>.9){
   wall('sign',mx+ox*.55,mz+oz*.55,ang,20,5.1,4.1,0xffffff,signUV('香 港 商 城'))
  }
  let street=!school&&style!=='tower'&&d>3.8 && r.d<r.road.w/2+13 && (r.x-mx)*ox+(r.z-mz)*oz>r.d*.62
  const facade=(y,h,count)=>{
   let tiles=max(1,Math.round(d/(high?3.45:3.95))),tx=pick([0,.25,.5,.75])
   if(d<1.8)panel('build',u,v,x,z,y,h,color,undefined,.73)
   else panel('facade',u,v,x,z,y,h,color,[tx,0,tx+tiles/4,count/4],.78)
  }
  if(street){
   if(floors>1)facade(4.0,H-4,floors-1)
   panel('build',u,v,x,z,-.12,4.12,0x756e66)
   let n=max(1,Math.round(d/7.7))
   for(let k=0;k<n;k++){
    let [fx,fz]=move(u,v,ang,(k+.5)*d/n),s=d/n
    box(fx,1.98,fz,s,3.92,.28,0x625951,ang,'detail')
    wall('shops',fx+ox*.18,fz+oz*.18,ang,s-.14,.05,3.93,0xfaf7ee,rectUV(floor(rnd()*32)))
    box(fx+ox*.26,4.06,fz+oz*.26,s+.06,.17,.78,0xd5c9b2,ang,'detail')
    const custom=shopFront(i,idx,k,fx,fz,ang,s)
    if(!commercial&&rnd()>.46){
     let t=pick([0xbf4739,0x488474,0x245479,0xd09a56,0x84463e])
     if(!custom)box(fx+ox*.8,2.94,fz+oz*.8,s-.18,.105,1.65,t,ang,'detail')
     if(!custom)box(fx+ox*1.61,2.85,fz+oz*1.61,s-.18,.24,.07,t,ang,'detail')
    }
    box(fx,2.04,fz,.12,4.05,.17,0x817567,ang,'detail')
   }
  }else facade(-.08,H+.08,floors)
  if(commercial)gallery(x,z,u,v,a,d,H)
  if(style==='tower')towerFace(x,z,u,v,a,d,H)
  if(d>2.0){
   if(!pitch)box(mx,H-.13,mz,d+.2,.34,.52,high?0x6e6058:0xd7d1c4,a,'roof')
   box(mx,.21,mz,d,.46,.32,0x938778,a,'build')
   if(high||street&&d>9){
    let n=max(1,Math.round(d/7.9))
    for(let k=0;k<=n;k++){
     let [fx,fz]=move(x,z,a,d*k/n)
     box(fx+ox*.13,(H+4)/2,fz+oz*.13,.4,H-3.9,.39,high?0xb19c82:0xe9dfcc,a,'detail')
    }
    if(high)for(let j=2;j<floors-1;j+=3)box(mx,1+j*3.08,mz,d+.2,.24,.65,0xb1a297,a,'build')
   }
  }
 })
}
function lamp(x,z,a,side){
 let dir=a-PI/2*side
 let at=d=>move(x,z,dir,d),[px,pz]=at(2.07),[qx,qz]=at(1.6)
 pole(x,.1,z,x,7.7,z,.119,0x3e5358,7,.063)
 pole(x,0,z,x,.94,z,.18,0x38484f,8,.145,'detail')
 pole(x,7.25,z,qx,7.84,qz,.062,0x4f6064,6)
 box(px,7.83,pz,1.1,.18,.39,0x495355,dir,'detail')
 box(px,7.73,pz,.91,.06,.35,0xfff1cd,dir,'glow')
 if(rnd()<.64){
  let [lx,lz]=at(-.61)
  pole(x,5.65,z,lx,5.65,lz,.05,0x684343,5)
  for(let j=0;j<2;j++){
   let h=4.91-j*1.28
   for(let [p,q,b,c] of [[-.53,-.39,.19,.34],[-.39,0,.34,.45],[0,.39,.45,.34],[.39,.53,.34,.19]])pole(lx,h+p,lz,lx,h+q,lz,b,0xe43221,9,c,'detail')
   box(lx,h+.55,lz,.32,.12,.32,0xe5b44c,dir,'detail')
   box(lx,h-.54,lz,.31,.14,.31,0xe8b747,dir,'detail')
   if(j)box(lx,h-.85,lz,.105,.51,.105,0xc7271f,dir,'detail')
  }
 }
}
function roadSign(x,z,a,name){
 pole(x,.13,z,x,3.65,z,.063,0x647077,7,undefined,'metalTile')
 box(x,3.4,z,3.42,1.01,.13,0xe6e7df,a,'metalTile')
 for(let s of [1,-1])wall('sign',x-s*sin(a)*.074,z+s*cos(a)*.074,a+(s===1?0:PI),3.36,2.92,.96,0xffffff,signUV(name))
}
function streetDetails(){
 for(let [kind,x,z,a,s] of furniture){
  if(pruned(x,z))winterTree(x,z)
  if(kind==='light')lamp(x,z,a,s)
  if(kind!=='park')patch('ao',x,.152,z,2.65,2.65,a,0xffffff)
 }
 for(let [x,z,a,s] of roadBoards){if(s==='芒砀中路')cornerBoard(x,z,a);else roadSign(x,z,a,s)}
 for(let i=0;i<4;i++){
  let a=i*PI/2, [x,z]=i===0?swSignal:move(0,0,a,-12.1,12.6),[u,v]=move(x,z,a,9)
  pole(x,0,z,x,6.5,z,.149,0x34434b,7,.105)
  pole(x,6.24,z,u,6.24,v,.099,0x46525a,6)
  for(let d of [4,8]){
   let [p,q]=move(x,z,a,d)
   box(p,5.87,q,.48,1.4,.39,0x17252b,a)
   for(let b=0;b<3;b++){
    let [j,k]=move(p,q,a,0,.24)
    box(j,6.28-b*.404,k,.28,.285,.07,(i%2?b===0:b===2)?[0xfc4135,0xffb728,0x20fd98][b]:0x37414a,a,'glow')
   }
  }
 }
}
// A quiet cartographic backdrop beyond the playable shore. At street level it
// blends back to the wooded bank, leaving the playable street grid unaltered.
function backdrop(){
 return new T.ShaderMaterial({
  side:T.DoubleSide,uniforms:{dusk:{value:0},night:{value:0}},
  vertexShader:`varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec3 p;uniform float dusk,night;
  float seed(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
  void main(){
   float factor=smoothstep(90.,450.,cameraPosition.y);
   float fog=1.-exp(-pow(length(p-cameraPosition)*.0026,2.));
   vec3 grass=mix(vec3(.284,.387,.17),vec3(.16,.19,.088),dusk);
   vec3 bank=mix(grass,mix(vec3(.59,.755,.83),vec3(.77,.35,.195),dusk),fog);
   ${cityWide?`
   vec2 field=mat2(.98,.199,-.199,.98)*p.xz;
   float grain=seed(floor(field*2.));
   float variation=seed(floor(field/vec2(37.,19.)));
   vec3 crops=mix(vec3(.09,.139,.038),vec3(.265,.254,.082),variation)*(.72+.52*grain);
   crops*=1.-.17*smoothstep(.25,.85,sin(6.*field.x))*(1.-smoothstep(50.,115.,length(p-cameraPosition)));
   bank=mix(crops,mix(vec3(.59,.755,.83),vec3(.77,.35,.195),dusk),fog);
   bank=mix(bank,vec3(.018,.03,.052),night*.962);`:''}
   vec2 q=p.xz/100.;
   float r=length(q);
   vec2 grid=abs(fract(q-0.5)-0.5)/max(fwidth(q),vec2(.001));
   vec3 tile=mix(vec3(.026,.101,.116),vec3(.005,.024,.048),smoothstep(4.,17.,r));
   tile+=vec3(.012,.028,.026)*(1.-smoothstep(0.,.94,min(grid.x,grid.y)));
   float ring=abs(fract(r*.5)-.5)*2./max(fwidth(r),.001);
   tile+=vec3(.013,.035,.033)*(1.-smoothstep(.05,1.15,ring))*(1.-smoothstep(9.,20.,r));
   gl_FragColor=vec4(mix(bank,tile,factor),1.);
   #include <colorspace_fragment>
  }`
 })
}
export function createWorld(scene){
 const mats={beyond:backdrop(),...materials(),...goldMaterials(),...mallMaterials(),...juranMaterials(),...shopMaterials(),...hantingMaterials(),...schoolMaterials(),...marketMaterials(),...haoMaterials(),...districtMaterials(),...parkMaterials(),...compoundMaterials()}
 const campusSurfaces=jtPreview?enhanceSurfaces(mats):null
 const pilotLighting=jtPreview?addPilotLights(scene,mats):null
 begin(mats)
 landscape()
 data.bld.forEach((b,index)=>{
  const id='C'+index,fit=survey.estates[id]
  if(!fit)return building(b)
  discardGeometry(()=>building(survey.history.blocks[id]))
  const [,p,f,tone,,style,meta]=b
  outerBuilding(p,f,style,20000+index,[tone,fit.front],fit)
  if(style==='ridge')slope(meta,3.08*f+1.1,tone==='rust'?0xa4604c:0x707a81,false,b[4])
 })
 separate('Wanda',wanda);flowerLight(...cornerLight);streetDetails();suburbs();buildPark();buildCompounds(compounds)
 const tick=finish(scene,cutDecks,"city")
 begin({...mats,...archMaterials()});buildArches();finish(scene,null,"bridges")

 const scenery=landmarks(scene,mats,begin,finish)
 const bazaars=cityWide?makeMarkets(scene,mats,begin,finish):null
 const trees=addTrees(scene,[...furniture,...districtTrees.map(a=>['tree',...a]),...yardTrees,...schools.flatMap(s=>s.trees),...landscapes.flatMap(s=>s.trees)])
 // Register all buildings once. Visibility depends on viewing distance,
 // never on the player crossing a district border.
 const parts=schools.map(area=>{
  const group=new T.Group(),local=area.materials()
  if(cityWide){
   local.nhPond??=mats.solid
   campusSurfaces(local);pilotLighting.school(local)
  }
  group.name=area.title
  begin({...mats,...local});buildSite(area)
  const draw=finish(group,null,area.key);scene.add(group)
  const [[l,t],,[r,b]]=area.bounds
  return (x,z,y,n)=>{
   group.visible=y>105||hypot(max(0,l-x,x-r),max(0,t-z,z-b))<1180
   if(!group.visible)return
   if(local.campusWindows){local.campusWindows.emissiveIntensity=.044+n*1.31;local.campusPlate.emissiveIntensity=.19+n*.92}
   if(local.nhGlass)local.nhGlass.emissiveIntensity=.11+n*1.44
   if(local.oldShop)local.oldShop.emissiveIntensity=.2+n*.65
   draw(x,z,y)
  }
 })
 const updateCity=cityWide?cityAssets(scene):null
 return (x,z,y,t,n,night=0,player)=>{
  updateCity?.(x,z,y)
  pilotLighting?.(n,night,player)
  mats.goldScreen.userData.flightTime.value=t
  goldLight(mats,n)
  mats.paifangGold.emissiveIntensity=.04+n*1.18;mats.paifangStone.emissiveIntensity=.13+n*.35
  mats.pavilionLight.emissiveIntensity=.03+n*1.68;mats.pavilionWood.emissiveIntensity=.09+n*.48
  mats.qWindows.emissiveIntensity=.09+n*.72;mats.qLight.emissiveIntensity=.11+n*1.85
  mats.outer.emissiveIntensity=.035+n*.75;mats.marketFront.emissiveIntensity=.21+n*.41
  mats.haoAtlas.emissiveIntensity=.19+n*.39
  mats.beyond.uniforms.night.value=night;mats.beyond.uniforms.dusk.value=n;tick(x,z,y)
  for(const draw of parts)draw(x,z,y,n)
  scenery(x,z,y,t,n)
  bazaars?.(x,z,y,n,t)
  trees(x,z,y,t)
  mats.jrName.emissiveIntensity=.48+n*.66;mats.jrPanel.emissiveIntensity=.11+n*.48;mats.jrPoster.emissiveIntensity=.31+n*.68
  mats.metalTile.emissiveIntensity=.09+n*.22;mats.redLetters.emissiveIntensity=.58+n*.77;mats.shopGlass.emissiveIntensity=.15+n*.42
  mats.shopNames.emissiveIntensity=.35+n*.63
  mats.shops.emissiveIntensity=.12+n*.69;mats.sign.emissiveIntensity=.19+n*.79
 }
}
