import * as THREE from 'three'
import localMap from './data.json' with { type: 'json' }

import {nearest} from './routes.js'
import district from './district.json'
const lots=district.bld.map(([p])=>{const xs=p.map(v=>v[0]),zs=p.map(v=>v[1]);return [Math.min(...xs)-2.5,Math.min(...zs)-2.5,Math.max(...xs)+2.5,Math.max(...zs)+2.5]})
function reserved(x,z){
 const a=nearest(x,z)
 return a.d<a.road.w/2+4||lots.some(([l,t,r,b])=>x>l&&x<r&&z>t&&z<b)
}
const {PI,sin,cos,abs,min,max,hypot,floor}=Math
export function addShore(scene) {
  const group=new THREE.Group()
  group.name='环城河 · 远岸植被'
  scene.add(group)
  addRiverTrees(group,localMap.river)
  return group
}

// A single alpha-tested canopy batch along the far bank. The rear tree
// crowns, willow fringes and low bushes have distinct silhouettes and scales.
function addRiverTrees(group,ring) {
  let seed=12505
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const range=(a,b)=>a+rand()*(b-a)
  const tile=384
  let tex=null
  if(typeof document!=='undefined'){
    const c=document.createElement('canvas')
    c.width=c.height=tile*2
    const g=c.getContext('2d')
    const line=(x,y,u,v,w,color)=>{
      g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
    }
    const dot=(x,y,w,h,col)=>{
      g.fillStyle=col;g.beginPath();g.ellipse(x,y,w,h,0,0,2*PI);g.fill()
    }
    for(let k=0;k<4;k++){
      g.save();g.translate(tile*(k%2),tile*floor(k/2));g.beginPath();g.rect(4,4,376,376);g.clip()
      if(k===3){
        for(let i=0;i<220;i++){
          let x=range(38,346),h=range(94,330)*(1-.3*abs(x-192)/154),a=range(-70,70)
          const col=['#a1a648','#657c2e','#829533','#c6bb5b','#658331'][i%5]
          g.fillStyle=col;g.beginPath();g.moveTo(x-7,381);g.quadraticCurveTo(x,381-h*.76,x+a,381-h)
          g.quadraticCurveTo(x+6,381-h*.59,x+7,381);g.fill()
          if(i%7===0)line(x+a,381-h,x+a*1.06,352-h,4,'#ccb573')
        }
      }else{
        const bush=k===2, willow=k===1
        if(!bush){
          line(192,380,197,186,12,'#5b4935')
          for(let j=0;j<10;j++) line(194,range(223,290),range(85,298),range(105,190),4,'#5d492e')
        }
        const palette=bush?['#2e542c','#466c30','#658b3b','#99ae45']:
          willow?['#3b612a','#5e8733','#79a039','#a3bd4c']:['#274d32','#396831','#54883c','#86a841']
        if(willow)for(let i=0;i<216;i++){
          const x=range(40,344),y=range(66,158),a=range(-9,9),len=range(135,220)
          const col=palette[floor(rand()*4)]
          line(x,y,x+a,y+len,2,col)
          for(let j=0;j<18;j++){
            const t=rand();dot(x+t*a+range(-3,3),y+t*len,range(1,2.8),range(3,8),col)
          }
        }
        const cy=bush?250:152,ry=bush?135:willow?72:105
        const clusters=[]
        for(let i=0;i<85;i++){
          const a=range(0,PI*2),r=Math.sqrt(rand())
          clusters.push([192+cos(a)*r*135,cy+sin(a)*r*ry,range(23,52)])
        }
        clusters.sort((a,b)=>b[1]-a[1])
        for(const [x,y,r] of clusters){
          dot(x,y,r*.88,r*.78,palette[y>cy?0:1])
          for(let i=0;i<62;i++){
            const a=rand()*PI*2,t=Math.sqrt(rand()),h=sin(a)*t
            const v=max(0,min(3,floor(1.65-h*1.5+(cy-y)/ry*.72+range(-.7,.7))))
            dot(x+cos(a)*t*r,y+h*r*.9,range(2.5,8),range(2,6),palette[v])
          }
        }
      }
      g.restore()
    }
    tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace
    tex.anisotropy=2;tex.minFilter=THREE.LinearMipmapLinearFilter
  }
  seed=98077
  const xyz=[],uv=[],colors=[]
  function leafCard(x,z,a,w,h,y,k,tint){
    const dx=cos(a)*w*.5,dz=sin(a)*w*.5
    const u=(k%2)*.5+.003,v=(1-floor(k/2))*.5+.003
    const l=[x-dx,y,z-dz],r=[x+dx,y,z+dz],L=[x-dx,y+h,z-dz],R=[x+dx,y+h,z+dz]
    xyz.push(...l,...r,...R,...l,...R,...L)
    uv.push(u,v,u+.494,v,u+.494,v+.494,u,v,u+.494,v+.494,u,v+.494)
    for(const s of [.49,.49,1,.49,1,1]) colors.push(s*tint,s*tint,s*tint)
  }
  const clear=[[-26,-367,25],[14,375,24],[-557,0,24],[531,10,31]]
  const blocked=(x,z)=>reserved(x,z)|| (z<-312&&z>-400&&abs(x+25)<25)||(z>325&&z<415&&abs(x-14)<25)||(x< -521&&x>-590&&abs(z)<25)||(x>478&&x<565&&abs(z-9)<25)||clear.some(([a,b,r])=>hypot(a-x,b-z)<r)
  function tree(x,z,a,w,h,y,k,tint) {
    leafCard(x,z,a,w,h,y,k,tint)
    if(k!==3)leafCard(x,z,a+1.35,w*.93,h*.98,y,k,tint*.93)
  }
  function outside(x,z){
    let inside=false
    for(let i=0,j=ring.length-1;i<ring.length;j=i++) {
      const [a,b]=ring[i],[u,v]=ring[j]
      if((b>z)!==(v>z)&&x<(u-a)*(z-b)/(v-b)+a)inside=!inside
    }
    return !inside
  }
  for(let i=0;i<ring.length;i++){
    const [ax,az]=ring[i],[bx,bz]=ring[(i+1)%ring.length]
    const d=hypot(bx-ax,bz-az)
    if(d<.35)continue
    const dx=(bx-ax)/d,dz=(bz-az)/d,a=Math.atan2(dz,dx)
    for(let layer=0;layer<4;layer++){
      const n=Math.ceil(d/[6,7.6,3.74,3][layer])
      for(let j=0;j<n;j++){
        const t=(j+range(.12,.88))*d/n
        const off=[range(9,16),range(2.5,7.5),range(.85,2.1),-.83][layer]
        const x=ax+t*dx+off*dz,z=az+t*dz-off*dx
        if(blocked(x,z)||layer<3&&!outside(x,z))continue
        const turn=a+range(-.42,.42),tint=range(.75,1.16)
        if(layer===0)tree(x,z,turn,range(12,21),range(9,17)+2*sin(x/31+z/61),-.26,0,tint*.81)
        if(layer===1)tree(x,z,turn,range(7,13),range(6.7,12),-.24,rand()<.55?1:0,tint)
        if(layer===2)tree(x,z,turn,range(5,10),range(1.4,4.1),-.27,2,tint)
        if(layer===3&&sin(x/14+z/9)+rand()>.8)tree(x,z,a,range(3.6,6.1),range(1.2,2.35),-1.3,3,tint)
      }
    }
  }
  const geom=new THREE.BufferGeometry()
  geom.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3))
  geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3))
  geom.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2))
  const material=new THREE.MeshBasicMaterial({map:tex,alphaTest:.31,side:THREE.DoubleSide,vertexColors:true})
  const trees=new THREE.Mesh(geom,material)
  trees.name='环城河 · 岸柳与芦苇'
  group.add(trees)
}
